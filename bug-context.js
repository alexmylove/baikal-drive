// Opt-in, pause-only bug context. No save, telemetry, identifiers or remote I/O.
const qualityNames={auto:'Авто',low:'Низкая',medium:'Средняя',high:'Высокая'};
const label='Скопировать данные для бага';
const number=(n,places)=>n.toFixed(places).replace('.',',');

export function bugText({build,metres,chapters,automatic,irkutsk,winter,quality}){
 if(!Number.isFinite(metres)||!/^\d+(?:\.\d+){1,3}$/.test(build))return '';
 const s=Math.max(0,metres);
 let nearest;
 for(const chapter of chapters){
  if(!nearest||Math.abs(chapter[0]-s)<Math.abs(nearest[0]-s))nearest=chapter;
 }
 let landmark='';
 if(nearest){
  const delta=nearest[0]-s, distance=Math.abs(delta);
  landmark=' · '+nearest[1]+(distance<100?'': ' ('+number(distance/1000,1)+' км '+(delta>0?'впереди':'позади')+')');
 }
 const pilot=irkutsk?'Иркутский':automatic?'Обычный':'Выключен';
 return ['На Байкал · '+build,'Маршрут: '+number(s/1000,2)+' км'+landmark,
  'Автопилот: '+pilot,'Сезон: '+(winter?'Зима':'Лето'),'Графика: '+(Object.hasOwn(qualityNames,quality)?qualityNames[quality]:'Не определена')].join('\n');
}

export function installBugContext(footer,read){
 const doc=footer.ownerDocument;
 const button=doc.createElement('button');button.type='button';button.id='copyBugContext';button.className='quiet';button.textContent=label;
 button.hidden=true;button.setAttribute('aria-live','polite');
 footer.insertBefore(button,footer.querySelector('a'));
 const manual=doc.createElement('label');manual.hidden=true;manual.id='bugContextManual';
 manual.style.cssText='display:block;margin:10px 0 0;font:inherit';
 manual.append('Выдели текст и скопируй вручную.');
 const field=doc.createElement('textarea');field.readOnly=true;field.rows=5;field.spellcheck=false;
 field.setAttribute('aria-label','Данные для бага');field.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;color:inherit;background:transparent;resize:vertical;user-select:text;-webkit-user-select:text';
 field.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()});
 manual.append(field);footer.after(manual);
 let stamp=0;
 function reset(){++stamp;manual.hidden=true;field.value='';button.textContent=label}
 button.addEventListener('click',async()=>{
  if(button.hidden)return;
  reset();
  const context=read(),text=context&&bugText(context);
  if(!text){button.textContent='Нет данных о поездке';return}
  const token=stamp;
  try{
   // Keep the write directly in the activation event. If the iframe policy
   // blocks it (or the API is unavailable), offer explicit manual selection.
   await doc.defaultView.navigator.clipboard.writeText(text);
   if(stamp===token&&!button.hidden)button.textContent='Скопировано';
  }catch{
   if(stamp!==token||button.hidden)return;
   field.value=text;manual.hidden=false;field.focus();field.select();
  }
 });
 return {mode(mode){reset();button.hidden=mode!=='menu'}};
}
