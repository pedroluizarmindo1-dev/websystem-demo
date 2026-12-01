// The provider can send an indexed list or an object of custom field definitions.
function fieldList(source){
 if(source==null||source===''||source===false)return [];
 if(Array.isArray(source))return source;
 if(typeof source!=='object')return [null];
 return Object.hasOwn(source,'fieldname')||Object.hasOwn(source,'name')?[source]:Object.values(source);
}

export function normalizeSupplierFields(...sources){
 const byName=new Map();
 let review=false;
 for(const source of sources){
  for(const field of fieldList(source)){
   const name=field?.fieldname??field?.name;
   if(typeof name!=='string'||!name.trim()||name.length>80||/[\x00-\x1f\x7f]/.test(name)||name in Object.prototype){
    review=true;
    continue;
   }
   if(!byName.has(name)&&byName.size===24){
    review=true;
    continue;
   }
   const previous=byName.get(name);
   const type=typeof field.fieldtype==='string'?field.fieldtype.trim().toLowerCase():previous?.fieldtype??'text';
   const fieldtype=['dropdown','radio','select'].includes(type)?'dropdown':'text';
   const flag=field.required;
   const required=!!previous?.required||flag===1||flag===true||(typeof flag==='string'&&/^(?:1|true|required)$/i.test(flag.trim()));
   const values=field.fieldoptions===''?previous?.fieldoptions??[]:field.fieldoptions??previous?.fieldoptions??[];
   const list=Array.isArray(values)?values:typeof values==='string'?values.split(/\r?\n|[,|;]/):[null];
   const fieldoptions=[];
   for(const value of list){
    if(typeof value!=='string'&&typeof value!=='number'){review=true;continue}
    const option=String(value).trim();
    if(!option||fieldoptions.includes(option))continue;
    if(option.length>120||fieldoptions.length===80){review=true;continue}
    fieldoptions.push(option);
   }
   byName.set(name,{fieldname:name,fieldtype,required,fieldoptions});
  }
 }
 const fields=[...byName.values()];
 return {fields,review:review||fields.some(field=>field.fieldtype==='dropdown'&&!field.fieldoptions.length)};
}
