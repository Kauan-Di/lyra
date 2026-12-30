var choice = localStorage.getItem('lyra-theme')
var dark = choice === 'dark' || (choice !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
if (dark) {
  document.documentElement.classList.add('dark')
  document.querySelector('meta[name="theme-color"]').content = '#070707'
}
