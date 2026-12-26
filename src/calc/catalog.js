export const constants=[
  ['Universal','h ℏ c₀ ε₀ μ₀ Z₀ G lP tP',[6.626070040e-34,1.0545718e-34,299792458,8.854187817e-12,1.2566370614e-6,376.730313461,6.67408e-11,1.616229e-35,5.39116e-44]],
  ['Electromagnetic','μN μB e Φ₀ G₀ KJ RK',[5.050783699e-27,9.274009994e-24,1.6021766208e-19,2.067833831e-15,7.748091731e-5,483597.8525e9,25812.8074555]],
  ['Atomic&Nuclear','mp mn me mμ a₀ α re λc γp λcp λcn R∞ μp μe μn μμ mτ',[1.672621898e-27,1.674927471e-27,9.10938356e-31,1.883531594e-28,5.2917721067e-11,7.2973525664e-3,2.8179403227e-15,2.4263102367e-12,2.6752219e8,1.32140985396e-15,1.31959090481e-15,10973731.568508,1.4106067873e-26,-9.28476462e-24,-.9662365e-26,-4.49044826e-26,3.16747e-27]],
  ['Physico-Chem','u F NA k Vm R c₁ c₂ σ',[1.66053904e-27,96485.33289,6.022140857e23,1.38064852e-23,.022710947,8.3144598,3.74177179e-16,.0143877736,5.670367e-8]],
  ['Adopted Values','g atm RK-90 KJ-90',[9.80665,101325,25812.807,483597.9e9]],
  ['Other','t',[273.15]]
].map(([name,names,values])=>[name,names.split(' '),values])
export const conversions=[
  ['Length',['in','cm',2.54],['ft','m',.3048],['yd','m',.9144],['mile','km',1.609344],['n mile','m',1852],['pc','km',3.085678e13]],
  ['Area',['acre','m²',4046.856]],
  ['Volume',['gal(US)','L',3.785412],['gal(UK)','L',4.54609]],
  ['Mass',['oz','g',28.34952],['lb','kg',.4535924]],
  ['Velocity',['km/h','m/s',1/3.6]],
  ['Pressure',['atm','Pa',101325],['mmHg','Pa',133.3224],['kgf/cm²','Pa',98066.5],['lbf/in²','kPa',6.894757]],
  ['Energy',['kgf·m','J',9.80665],['J','cal',1/4.1858]],
  ['Power',['hp','kW',.7457]],
  ['Temperature',['°F','°C',5/9,32]]
].map(([name,...pairs])=>[name,pairs.flatMap(([a,b])=>[a+'▸'+b,b+'▸'+a]),
  pairs.flatMap(([, ,f,z=0])=>[x=>(x-z)*f,x=>x/f+z])])
export const lookup=groups=>Object.fromEntries(groups.flatMap(([,names,v])=>names.map((k,i)=>[k,v[i]])))
export const constant=lookup(constants),convert=lookup(conversions)
