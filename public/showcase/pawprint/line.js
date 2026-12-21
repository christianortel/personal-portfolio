export const brand="Pawprint Peptides", key="pawprint-collection-1";
export const items=[
 ["copper-duo","GHK-Cu + KPV","Balm","jar","30 g",69,"#12459f","Copper tripeptide-1 and KPV in a single balm matrix."],
 ["nisin","Nisin","Gel","tube","30 g",49,"#08746f","A single-peptide gel with nisin, a peptide in the lantibiotic family."],
 ["bpc-kpv","BPC-157 + KPV","Powder","pouch","10 sachets",89,"#564aa1","A two-peptide powder pairing BPC-157 with the tripeptide KPV. Individually sealed in foil sachets."],
 ["ghk-cu","GHK-Cu","Gel","pump","30 mL",59,"#234994","Copper tripeptide-1 in a gel matrix. A single-compound presentation in an airless pump."],
 ["trio","BPC-157 + KPV + Cartalax","Cream","jar","30 g",79,"#15675e","A three-peptide cream pairing BPC-157 and KPV with the tripeptide Cartalax."],
 ["kpv","KPV","Powder","pouch","10 sachets",59,"#22478b","Lysine, proline and valine form the three-residue sequence KPV. A single-peptide powder in individual sachets."],
 ["pinealon","Epithalon + Pinealon","Gel","pump","30 mL",69,"#6742a1","One tetrapeptide and one tripeptide in a two-component gel. Supplied in an airless pump format."],
 ["copper","GHK-Cu","Cream","tube","30 g",55,"#934722","A single copper peptide in a cream matrix. The same peptide is also listed in an airless gel format."]
].map(([id,name,format,shape,size,price,tone,copy],index)=>({id,name,format,shape,size,price,tone,copy,index,parts:name.split(' + '),kind:name.includes('+')?'Blend':'Single peptide',sku:'PP-'+format.slice(0,2).toUpperCase()+'-0'+(index+1),pack:({jar:"Wide-mouth jar",tube:"Squeeze tube",pouch:"Foil sachets",pump:"Airless pump"})[shape]}));
export const mark=new Image();
mark.src="media/emblem.svg";
export const lettering=new Image();
lettering.src="media/word.svg";
