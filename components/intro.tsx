/**
 * Заставка при запуске: две доски сходятся в букву «М», клин встаёт
 * на место, потом выходит — и буква раскрывается, как дверцы шкафа.
 *
 * Это не ролик и не пауза. Страница в это время уже грузится под дверцами:
 * готова — открываем, не готова — дверцы ждут, но не дольше 2,6 секунды.
 * Коснулись экрана — открываем сразу.
 *
 * Показываем один раз за запуск. В установленном приложении — на любой
 * странице, в браузере — только на главной: человек, который пришёл по ссылке
 * на конкретную кухню, должен сразу увидеть кухню.
 *
 * Решает скрипт в браузере, а не сервер: страницы для гостей лежат в общей
 * памяти (worker.ts) и у всех одинаковые. Без скрипта заставки просто нет,
 * поэтому Google и люди с отключённой анимацией её не видят.
 */
const HALF = 'M0 0H29L58.4 55V92L28 38V86H38V100H0V86H6V14H0Z'

const START = `(function(){try{
var d=document.documentElement,s=sessionStorage;
if(s.getItem('intro')||location.pathname.indexOf('/tg')===0)return;
var app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
if(!app&&location.pathname!=='/')return;
s.setItem('intro','1');
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
d.setAttribute('data-intro','play');
var t=performance.now(),done=0;
function open(){if(done)return;done=1;d.setAttribute('data-intro','open');setTimeout(function(){d.removeAttribute('data-intro')},900)}
function ready(){setTimeout(open,Math.max(0,1250-(performance.now()-t)))}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
setTimeout(open,2600);
document.querySelector('.intro').addEventListener('pointerdown',open);
}catch(e){document.documentElement.removeAttribute('data-intro')}})()`

export function Intro() {
  return (
    <>
      <div className="intro" aria-hidden>
        <div className="intro-door">
          <svg viewBox="0 0 60 100" className="intro-half">
            <path d={HALF} />
          </svg>
        </div>
        <div className="intro-door intro-door-right">
          <svg viewBox="0 0 60 100" className="intro-half">
            <path d={HALF} />
          </svg>
        </div>
        <div className="intro-wedge">
          <span />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: START }} />
    </>
  )
}
