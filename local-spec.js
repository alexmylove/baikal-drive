import {MAZDA_DIMENSIONS,MAZDA_COLORS} from './mazda-spec.js';
// Measurements in metres. Traffic and render meshes share one axle frame.
// Running mass is an estimate, including a driver and fuel.
const models={
 kopek:    [4.073,1.611,1040,2.424,1.440,.294,.17],
 seven:    [4.145,1.620,1140,2.424,1.446,.294,.17],
 camry40:  [4.815,1.820,1590,2.775,1.480,.332,.154],
 camry70:  [4.885,1.840,1645,2.825,1.455,.336,.155],
 lacetti:  [4.515,1.725,1280,2.600,1.445,.304,.145],
 gelik:    [4.762,1.867,2530,2.850,1.954,.388,.216],
 cruiser:  [4.955,1.980,2740,2.850,1.945,.392,.232],
 c5:       [4.400,1.830,1560,2.630,1.588,.339,.19]
};
const fleet={
 36:['lacetti',0xa6a9ae,'corollaE180',[4.3434031,1.7045554,1320,2.5462264,1.3814400,.30938354,.1785541]],
 35:['mazda6',MAZDA_COLORS[0],undefined,MAZDA_DIMENSIONS],
 34:['lacetti',0xa13d39,'mintHatch',[3.78,1.67,1085,2.391,1.473,.289,.158]],
 0:['camry70',0x353942],1:['cruiser',0xedece3],2:['lacetti',0xb7bdc0,'500'],
 4:['camry40',0x869cab,'fielder',[4.410,1.695,1360,2.600,1.490,.311,.155]],7:['camry40',0xe8e8e3],9:['camry70',0xd4cfc5,'jzx100',[4.760,1.755,1490,2.730,1.400,.318,.155]],
 12:['kopek',0xe0d5aa],13:['gelik',0x171c20],14:['lacetti',0x6b879b,'leafze1',[4.515,1.790,1590,2.70781267,1.540,.32998291,.207]],
 16:['kopek',0x53817b,'niva',[3.740,1.680,1290,2.200,1.640,.343,.220]],17:['camry40',0xffc225,'700'],19:['c5',0x3166aa],
 20:['seven',0x284e45],21:['c5',0x667b7c,'crv25',[4.704,1.892,1670,2.758,1.704,.373,.197]],22:['camry40',0xc5c8cb,'accord18',[4.906,1.881,1600,2.8296,1.436,.331,.124]],
 23:['lacetti',0xb4a18b,'duster',[4.323,1.816,1450,2.675100,1.682,.33889225,.210]],24:['gelik',0x536e7d,'tucson',[4.534,1.833,1700,2.673345,1.661,.357143,.180]],25:['camry70',0x52758c,'model3',[4.846,1.872,1800,2.954791,1.457,.367333,.185]],
 26:['kopek',0xaeb3b1,'odyssey',[4.856,1.820,1850,2.850791,1.695,.339,.133]],27:['cruiser',0xb1b5b8],28:['camry40',0x60786a,'audiavant',[4.480,1.781,1500,2.615858,1.437,.31682017,.155]],
 29:['seven',0x953b41,'m3e46',[4.495,1.777,1600,2.731260,1.373,.331,.134]],30:['c5',0xd4d3cc,'crv25',[4.704,1.892,1670,2.758,1.704,.373,.197]],31:['kopek',0xc57545,'carpet']
};
export function localSpec(id){
 const row=fleet[id];if(!row)return null;
 const [model,color,extra]=row;
 const dimensions=row[3]??models[model];
 const [length,width,mass,base,height,radius,clearance]=dimensions;
 return {id,model,color,extra,dimensions,length,width,mass,base,height,radius,clearance,...(String(id)==='35'?{renderedModel:'Mazda 6 Sedan 2011'}:{}),...(String(id)==='36'?{renderedModel:'Toyota Corolla E180 EU'}:{}),...(String(id)==='34'?{renderedModel:'Mint 1990s Compact Hatchback'}:{}),...(String(id)==='4'?{renderedModel:'Toyota Corolla Fielder NZE144G'}:{}),...(String(id)==='9'?{renderedModel:'Toyota Mark II JZX100'}:String(id)==='16'?{renderedModel:'Lada Niva'}:String(id)==='2'?{renderedModel:'Daewoo Nexia 2004 — такси 500–700'}:{})}
}

