let dicts = {};
export async function loadLanguage(lang){
  if(dicts[lang]) return dicts[lang];
  try{
    const res = await fetch(`./i18n/locales/${lang}.json`, { cache: 'no-cache' });
    dicts[lang] = res.ok ? await res.json() : {};
  }catch{
    dicts[lang] = {};
  }
  return dicts[lang];
}
export function getTranslation(word, lang='en'){
  const d = dicts[lang] || {};
  return d[word] || word;
}