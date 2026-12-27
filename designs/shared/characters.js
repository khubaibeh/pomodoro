const roster = {pip:'Pip',moss:'Moss',luma:'Luma'}
const poses = {idle:'Ready',focus:'Focus',paused:'Paused',break:'Break',complete:'Complete',wave:'Hello'}
const sprite = (name, action) => `<span class="sprite" data-char="${name}" data-action="${action}"></span>`
function motion(){
  document.documentElement.classList.toggle('motion-off',document.hidden||document.documentElement.dataset.paused==='true')
}
document.addEventListener('visibilitychange',motion)
motion()
