window.MathJax={startup:{typeset:false},svg:{fontCache:'none'},options:{enableMenu:false},tex:{packages:['base','ams','newcommand','noundefined'],maxMacros:300,maxBuffer:4096}}
// The app comes in two languages, each a file of its own made from the same source (tools/language.cjs)
{let en=false;try{en=localStorage.getItem('so-toan:language:v1')==='en'}catch{}
if(en)document.documentElement.lang='en'
document.write('<script defer src="main'+(en?'.en':'')+'.js"><\/script>')}
