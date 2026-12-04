import React from 'react';

export default function RecipeCreator() {
 const [open, setOpen] = React.useState(false);
 const dialog = React.useRef(null);
 React.useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
 return <><button type="button" className="chip recipe-create" onClick={() => setOpen(true)}>＋ Создать свой рецепт</button>{open && <dialog ref={dialog} className="recipe-dialog" aria-labelledby="recipe-title" onClose={() => setOpen(false)}><button type="button" className="recipe-close" aria-label="Закрыть" onClick={() => dialog.current?.close()}>×</button><h2 id="recipe-title">Создать свой рецепт</h2><p>Пока эта функция недоступна. Приносим извинения — мы работаем над её запуском.</p></dialog>}</>;
}
