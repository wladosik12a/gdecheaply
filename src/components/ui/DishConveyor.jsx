import {useConveyorMotion} from './useConveyorMotion';
import React, {useEffect, useRef, useState} from 'react';
import RecipeCreator from './RecipeCreator';
import './dish-conveyor.css';
const dishImage=id=>import.meta.env.BASE_URL+'dishes/'+(['omelette','oatmeal','pasta','chicken','salad','sandwich'][id-1])+'.webp';
export default function DishConveyor({dishes,selected}) {
 const [paused,setPaused]=useState(false),[open,setOpen]=useState(null);
 const dialog=useRef(null), trigger=useRef(null), belt=useRef(null);
 const motion=useConveyorMotion(belt,paused,open,dishes.length);
 useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close()},[open]);
 useEffect(()=>{
  if (!open) return;
  const marker = 'dish-dialog-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  history.pushState({...history.state, gdeDishDialog:marker}, '');
  const onBack = () => setOpen(null);
  window.addEventListener('popstate', onBack);
  return () => {
   window.removeEventListener('popstate', onBack);
   if (history.state?.gdeDishDialog === marker) history.back();
  };
 },[open]);
 const close=()=>{setOpen(null);trigger.current?.focus()};
 return <section className="dish-conveyor"><div className="card conveyor-intro"><span className="lbl">ВАШ РАЦИОН</span><h2>Что приготовим?</h2><p className="hint">Нажмите на тарелку, чтобы посмотреть продукты. Выберите до 3 блюд для общего списка.</p></div>
 <div ref={belt} className="conveyor-stage" {...motion.handlers}><div className="conveyor-track"/><div className="conveyor-island">Где дешевле <span>Мой рацион</span></div>{dishes.map((d,i)=>{const a=i*Math.PI*2/dishes.length;const depth=(Math.sin(a)+1)/2;return <button key={d.id} className={'conveyor-plate '+(selected.includes(d.id)?'chosen':'')} style={{left:'50%',top:'49%',transform:`translate(-50%,-50%) scale(${.76+.24*depth})`,zIndex:Math.round(10+depth*10),'--plate-ring':['#b8dbb3','#e2b66f','#94b9d4','#d7a5ac','#97c6a0','#c7acdc'][i%6]}} aria-label={d.n+', посмотреть продукты'} onClick={e=>{trigger.current=e.currentTarget;setOpen(d)}}>{d.custom?<span className="custom-plate" aria-hidden="true">🍽️</span>:<img className="plate-photo" src={dishImage(d.id)} alt="" draggable="false" />}<span className="plate-name">{d.n}</span>{selected.includes(d.id)&&<span className="plate-check">✓</span>}</button>})}</div>
 <div className="conveyor-controls"><button aria-label="Предыдущее блюдо" onClick={()=>{setPaused(true);motion.step(-1)}}><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg></button><button aria-pressed={paused} aria-label={paused?'Запустить ленту':'Остановить ленту'} onClick={()=>setPaused(v=>!v)}><svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">{paused?<path d="M5 3.4v9.2a.6.6 0 0 0 .9.5l7.4-4.6a.6.6 0 0 0 0-1L5.9 2.9a.6.6 0 0 0-.9.5Z" />:<><rect x="4" y="3" width="2.6" height="10" rx="0.8"/><rect x="9.4" y="3" width="2.6" height="10" rx="0.8"/></>}</svg></button><button aria-label="Следующее блюдо" onClick={()=>{setPaused(true);motion.step(1)}}><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg></button></div>
 <div className="lbl">БЛЮДА · ВЫБРАНО {selected.length} ИЗ 3</div><div className="conveyor-choices">{dishes.map(d=><button key={d.id} className={'chip '+(selected.includes(d.id)?'on':'')} onClick={e=>{trigger.current=e.currentTarget;setOpen(d)}}>{d.e} {d.n}{selected.includes(d.id)?' ✓':''}</button>)}<RecipeCreator hasRecipe={dishes.some(d=>d.custom)}/></div>
 <dialog ref={dialog} className="dish-dialog" onCancel={close} onClose={()=>setOpen(null)} onClick={e=>{if(e.target===dialog.current)close()}}><div className="dish-dialog-inner">{open&&<><button className="dish-close ib" aria-label="Закрыть состав блюда" onClick={close}>×</button><div className="dish-dialog-food">{open.custom?<span aria-hidden="true">🍽️</span>:<img src={dishImage(open.id)} alt={open.n} />}</div><h2>{open.n}</h2><p className="hint">{open.t}</p>{open.custom && <><div className="lbl">КАК ПРИГОТОВИТЬ</div><p>{open.recipe}</p><p className="hint">Рецепт составлен моделью — проверьте состав и рекомендации.</p></>}<div className="lbl">ЧТО НУЖНО КУПИТЬ</div><div className="hint">Количество упаковок для списка покупок</div>{open.ingredients.map(p=><div className="line" key={p.id}><span className="th">{p.emoji}</span><div className="inf"><div className="nm">{p.name}</div><div className="meta">{p.store}</div></div><div className="pr">×{p.qty}<small>{p.price}</small></div></div>)}<button className="btn" data-dish={open.id} disabled={!selected.includes(open.id)&&selected.length>=3}>{selected.includes(open.id)?'Убрать из рациона':'Добавить в рацион'}</button>{!selected.includes(open.id)&&selected.length>=3&&<p className="hint">Уже выбрано 3 блюда. Уберите одно, чтобы добавить другое.</p>}</>}</div></dialog>
 </section>;
}


