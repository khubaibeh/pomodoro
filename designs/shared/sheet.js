const paint=()=>{
  const cs=getComputedStyle(document.body)
  for(const s of document.querySelectorAll('[data-token]')){
    s.querySelector('i').style.background=`var(${s.dataset.token})`
    s.querySelector('code').textContent=cs.getPropertyValue(s.dataset.token).trim()
  }
}
const words=['Not rated','Rough','Okay','Good','Great','Excellent']
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.id==='theme'){b.textContent=document.body.classList.toggle('dark')?'Light mode':'Dark mode';paint();return}
  const group=b.closest('[data-rating]')
  if(group&&b.classList.contains('star')){
    const stars=[...group.querySelectorAll('.star')]
    const n=stars.indexOf(b)+1
    stars.forEach((s,i)=>{s.classList.toggle('on',i<n);s.setAttribute('aria-checked',String(i+1===n))})
    group.querySelector('.rating-label').textContent=words[n]
  }else if(b.closest('.segmented')){
    for(const o of b.parentElement.children)o.setAttribute('aria-pressed',String(o===b))
  }else if(b.querySelector('.switch')){
    const s=b.querySelector('.switch');s.classList.toggle('on');s.setAttribute('aria-checked',String(s.classList.contains('on')))
  }else if(b.classList.contains('check-btn')){
    b.querySelector('.check').classList.toggle('on');b.setAttribute('aria-pressed',String(b.querySelector('.check').classList.contains('on')))
  }
})
paint()
