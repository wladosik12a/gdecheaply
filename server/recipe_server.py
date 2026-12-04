"""Local recipe gateway. Bind only to loopback; a separate HTTPS gateway is needed remotely."""
import json
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen

MODEL = 'qwen3:4b-instruct'
ORIGINS = {'http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:5260', 'http://localhost:5260', 'https://wladosik12a.github.io'}
busy = threading.BoundedSemaphore(1)
requests_lock = threading.Lock()
recent_requests = []


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body):
        data = json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        if self.headers.get('Origin') in ORIGINS:
            self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
            self.send_header('Vary', 'Origin')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.reply(204, {})

    def do_POST(self):
        if self.path != '/api/recipes/generate':
            return self.reply(404, {'error': 'Не найдено'})
        if self.headers.get('Origin') not in ORIGINS:
            return self.reply(403, {'error': 'Источник не разрешён'})
        if not busy.acquire(blocking=False):
            return self.reply(429, {'error': 'Модель занята. Попробуйте чуть позже.'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 4096:
                return self.reply(400, {'error': 'Некорректный запрос'})
            body = json.loads(self.rfile.read(size))
            title = body.get('title', '').strip()
            description = body.get('description', '').strip()
            if not title or len(title) > 100 or len(description) > 500:
                return self.reply(400, {'error': 'Укажите название до 100 и пожелания до 500 символов.'})
            now = time.monotonic()
            with requests_lock:
                recent_requests[:] = [stamp for stamp in recent_requests if now - stamp < 3600]
                if len(recent_requests) >= 30 or recent_requests and now - recent_requests[-1] < 5:
                    return self.reply(429, {'error': 'Слишком много запросов. Попробуйте позже.'})
                recent_requests.append(now)
            prompt = ('Верни только JSON: {"title":"название", "recipe":"способ приготовления на русском, 70–110 слов", '
                      '"ingredients":["ингредиент с количеством"]}. Не указывай цены и магазины. '
                      'Не давай медицинских советов, рекомендаций как часто есть блюдо, обещаний пользы для тренировок и точных БЖУ. '
                      'Опиши только шаги приготовления. Учитывай пожелания, не включай запрещённые продукты. '
                      'Используй только кулинарно подходящие ингредиенты для названного блюда. Не смешивай мясо со сладкими десертами. '
                      'Блюдо: ' + title + '\nПожелания: ' + description)
            deadline = time.monotonic() + 8.5
            for attempt in range(3):
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError('Время ожидания истекло')
                instruction = prompt if not attempt else prompt + '\nСтрого напиши не менее 60 слов в поле recipe.'
                payload = json.dumps({'model': MODEL, 'prompt': instruction, 'stream': False, 'format': 'json', 'keep_alive': -1,
                                      'options': {'num_ctx': 2048, 'num_predict': 600}}).encode()
                req = Request('http://127.0.0.1:11434/api/generate', data=payload, headers={'Content-Type': 'application/json'})
                with urlopen(req, timeout=remaining) as response:
                    result = json.loads(json.loads(response.read(1_000_000))['response'])
                if isinstance(result.get('recipe'), str) and 15 <= len(result['recipe'].split()) <= 120:
                    break
            name, recipe, ingredients = result.get('title'), result.get('recipe'), result.get('ingredients')
            if not isinstance(name, str) or not isinstance(recipe, str) or not isinstance(ingredients, list):
                raise ValueError('Некорректный ответ модели')
            clean = [x.strip()[:160] for x in ingredients if isinstance(x, str) and x.strip()][:20]
            if not clean or not 15 <= len(recipe.split()) <= 120:
                raise ValueError('Некорректная длина рецепта')
            self.reply(200, {'title': name.strip()[:100], 'recipe': recipe.strip()[:3000], 'ingredients': clean})
        except TimeoutError:
            self.reply(503, {'error': 'Модель не успела ответить за 10 секунд. Подождите немного и попробуйте снова.'})
        except Exception as exc:
            print('Recipe generation error:', type(exc).__name__, str(exc)[:160], flush=True)
            self.reply(503, {'error': 'Не удалось составить рецепт. Проверьте запуск Ollama и модели.'})
        finally:
            busy.release()


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8111), Handler).serve_forever()
