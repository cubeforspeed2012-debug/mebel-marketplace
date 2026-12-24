/**
 * Заставка при запуске: две доски сходятся в букву «М», клин встаёт
 * на место, из-за буквы выезжает «ebel» — и надпись раскрывается
 * вместе с дверцами шкафа.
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

/** «ebel» контурами: шрифт к этому моменту ещё не загружен */
const EBEL =
  'M162.8 101.8Q152.1 101.8 144.1 97.5Q136 93.2 131.6 84.7Q127.3 76.1 127.3 63.5Q127.3 50.5 131.9 41.3Q136.6 32.1 145.2 27.2Q153.8 22.2 165.7 22.2Q177.2 22.2 184.4 26.6Q191.6 31 194.9 38.7Q198.3 46.4 198.3 56Q198.3 58.7 198 61.5Q197.8 64.4 197.1 67.3H146.9V54.2H176.9L173.5 56.6Q173.6 51.1 172.8 47.2Q171.9 43.3 169.8 41.2Q167.6 39.2 163.7 39.2Q159.1 39.2 156.5 42.1Q154 45 152.9 49.6Q151.9 54.3 151.9 59.8Q151.9 66.6 153.3 72.1Q154.7 77.7 158.4 81Q162 84.3 168.6 84.3Q172.9 84.3 178.2 82.7Q183.5 81 189.3 77.9L197.3 90.4Q188.8 96.2 180 99Q171.2 101.8 162.8 101.8ZM234.3 101.8Q228.3 101.8 221.7 101.2Q215.1 100.6 207.3 99.2V0.7L211 6.9L198.6 2.8V-9.2L231.3 -10.6V36.2L228.3 32.7Q233.3 27.9 239.2 25Q245.2 22.2 252 22.2Q260.3 22.2 266.5 26.5Q272.8 30.8 276.3 39.3Q279.8 47.8 279.8 60.4Q279.8 69 277.7 76.6Q275.6 84.2 270.6 89.8Q265.5 95.5 256.6 98.7Q247.7 101.8 234.3 101.8ZM238.5 85Q247.4 85 251.2 78.9Q254.9 72.8 254.9 62.4Q254.9 55.4 253.5 50.4Q252 45.3 249.3 42.4Q246.6 39.6 242.5 39.6Q239.2 39.6 235.8 41.4Q232.5 43.1 228.5 46.5L231.3 39.5V89.1L228.5 83.6Q234.3 85 238.5 85ZM319 101.8Q308.4 101.8 300.4 97.5Q292.3 93.2 287.9 84.7Q283.5 76.1 283.5 63.5Q283.5 50.5 288.2 41.3Q292.9 32.1 301.5 27.2Q310.1 22.2 322 22.2Q333.5 22.2 340.7 26.6Q347.9 31 351.2 38.7Q354.5 46.4 354.5 56Q354.5 58.7 354.3 61.5Q354.1 64.4 353.4 67.3H303.2V54.2H333.2L329.8 56.6Q329.9 51.1 329.1 47.2Q328.2 43.3 326 41.2Q323.8 39.2 320 39.2Q315.4 39.2 312.8 42.1Q310.3 45 309.2 49.6Q308.1 54.3 308.1 59.8Q308.1 66.6 309.6 72.1Q311 77.7 314.7 81Q318.3 84.3 324.8 84.3Q329.2 84.3 334.5 82.7Q339.8 81 345.6 77.9L353.6 90.4Q345.1 96.2 336.3 99Q327.5 101.8 319 101.8ZM390.1 86.3 388.6 84.3 398.8 87.8V100H357.6V87.8L367.8 84.3L366.1 86.3V4.7L367.5 6.1L357.6 2.8V-9.2L390.1 -10.6Z'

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
function ready(){setTimeout(open,Math.max(0,1800-(performance.now()-t)))}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
setTimeout(open,2600);
document.querySelector('.intro').addEventListener('pointerdown',open);
}catch(e){document.documentElement.removeAttribute('data-intro')}})()`

/** Надпись целиком. Она на обеих дверцах сразу, каждая показывает свою половину. */
function Sign() {
  return (
    <div className="intro-sign">
      <div className="intro-ebel">
        <div className="intro-window">
          <svg viewBox="114 -13 285 120">
            <use href="#intro-ebel" />
          </svg>
        </div>
      </div>
      <svg viewBox="0 0 60 100" className="intro-half">
        <use href="#intro-half" />
      </svg>
      <div className="intro-flip">
        <svg viewBox="0 0 60 100" className="intro-half">
          <use href="#intro-half" />
        </svg>
      </div>
      <div className="intro-wedge">
        <span />
      </div>
    </div>
  )
}

export function Intro() {
  return (
    <>
      <div className="intro" aria-hidden>
        <svg width="0" height="0" className="absolute">
          <defs>
            <path id="intro-half" d={HALF} />
            <path id="intro-ebel" d={EBEL} />
          </defs>
        </svg>
        <div className="intro-door">
          <Sign />
        </div>
        <div className="intro-door intro-door-right">
          <Sign />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: START }} />
    </>
  )
}
