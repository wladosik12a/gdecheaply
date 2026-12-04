import React from 'react';

export default function RecipeCreator({hasRecipe}) {
 const [open,setOpen]=React.useState(false),[title,setTitle]=React.useState(''),[description,setDescription]=React.useState(''),[recipe,setRecipe]=React.useState(null),[choices,setChoices]=React.useState([]),[selected,setSelected]=React.useState({}),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
 const dialog=React.useRef(null);
 React.useEffect(()=>{if(open)dialog.current?.showModal()},[open]);
 async function generate(e){
  e.preventDefault();setError('');setBusy(true);setRecipe(null);
  try {
   const base=(import.meta.env.VITE_RECIPE_API_BASE || window.GDECHEAPLY_RECIPE_API_BASE || (['localhost','127.0.0.1'].includes(location.hostname)?'http://127.0.0.1:8111':'')).replace(/\/$/,'');
   if(!base)throw new Error('Сервис рецептов пока не подключён.');
   const response=await fetch(base+'/api/recipes/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,description}),signal:AbortSignal.timeout(10000)});
   const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось составить рецепт.');
   const found=await Promise.all(data.ingredients.map(async ingredient=>{
    const query=ingredient.replace(/^\s*\d+(?:[.,]\d+)?\s*(?:г|кг|мл|л|шт\.?|ст\.\s*л\.?|ч\.\s*л\.?)\s*/i,'').replace(/\s*[,—–-].*$/,'').replace(/\s+\d.*$/,'').trim();
    if(query.length<3 || !/[а-яёa-z]/i.test(query))return [];
    const {items}=await window.staticCatalog.search({q:query,limit:100});
    return items.filter(p=>p.price!=null&&(!p.currency||p.currency==='RUB')).sort((a,b)=>Number(a.price)-Number(b.price)).slice(0,5);
   }));
   setRecipe(data);setChoices(found);setSelected({});
  }catch(err){setError(err.name==='TimeoutError'?'Модель не успела ответить за 10 секунд. Попробуйте ещё раз.':err instanceof TypeError?'Не удалось связаться с сервисом рецептов. Проверьте, что он запущен.':err.message||'Не удалось связаться с сервисом рецептов.');}finally{setBusy(false)}
 }
 function save(){
  const offers=recipe.ingredients.map((_,i)=>choices[i]?.find(x=>x.id===selected[i])||null);
  if(window.saveCustomDish?.({...recipe,offers})){dialog.current?.close();setOpen(false)}
 }
 return <><button type="button" className="chip recipe-create" onClick={()=>setOpen(true)}>{hasRecipe?'Мой рецепт':'＋ Создать свой рецепт'}</button>{open&&<dialog ref={dialog} className="recipe-dialog" aria-labelledby="recipe-title" onClose={()=>setOpen(false)}><button type="button" className="recipe-close" aria-label="Закрыть" onClick={()=>dialog.current?.close()}>×</button><h2 id="recipe-title">Создать свой рецепт</h2>{hasRecipe?<><p>Пока можно сохранить одно своё блюдо.</p><button className="chip" onClick={()=>{window.deleteCustomDish?.();dialog.current?.close();setOpen(false)}}>Удалить свой рецепт</button></>:<><form onSubmit={generate}><label>Название блюда<input className="inp" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={100} placeholder="Например, творожная запеканка"/></label><label>Пожелания<textarea className="inp recipe-description" value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} placeholder="Например, больше белка и немного ванили"/><small>{description.length}/500</small></label><button className="btn" disabled={busy}>{busy?'Составляем рецепт…':'Составить рецепт'}</button></form>{error&&<p role="alert" className="recipe-error">{error}</p>}{recipe&&<><h3>{recipe.title}</h3><p>{recipe.recipe}</p><div className="lbl">ЧТО НУЖНО КУПИТЬ</div><p className="hint">Проверьте подходящие товары: вес и состав могут отличаться.</p>{recipe.ingredients.map((ingredient,i)=><div key={i} className="recipe-ingredient"><strong>{ingredient}</strong><select value={selected[i]||''} onChange={e=>setSelected({...selected,[i]:e.target.value})}><option value="">{choices[i]?.length?'Выбрать подходящий товар':'Совпадений пока нет'}</option>{choices[i]?.map(p=><option key={p.id} value={p.id}>{p.name} · {p.store} · {p.price} ₽</option>)}</select></div>)}<button type="button" className="btn" onClick={save}>Сохранить блюдо</button></>}</>}</dialog>}</>;
}
