// Combat and economy rules. No page code in here: the page listens through Engine.on().
const LEVEL_CAP=130,REBIRTH_LVL=100,JOURNEY_LVL=80,MAX_RANK=8,RANK_AT=[105,112,119,126]; // past 100, skills can grow a rank further every seven levels
const RACES={
 human:{name:'Human',line:'Curious, stubborn, quick to learn.',pro:['15% more experience','Starts with 1 extra skill point'],con:['Rests 25% slower'],mods:{xp:.15,rest:-.25}},
 elf:{name:'Elf',line:'Fast hands, light bones.',pro:['Attacks 12% faster','6% chance to dodge'],con:['12% less health'],mods:{haste:.12,dodge:.06,hp:-.12}},
 dwarf:{name:'Dwarf',line:'Built like a cellar door.',pro:['15% more health','25% more armor'],con:['Attacks 10% slower'],mods:{hp:.15,armor:.25,haste:-.1}},
 orc:{name:'Orc',line:'Hits first, haggles badly.',pro:['15% more physical damage','10% more health'],con:['15% less spell damage','Shops pay 15% less'],mods:{phys:.15,hp:.1,spell:-.15,sell:-.15}},
 goblin:{name:'Goblin',line:'Finds things. Sells things.',pro:['30% better chance of loot','Shops pay 20% more'],con:['12% less health','6% less damage'],mods:{loot:.3,sell:.2,hp:-.12,dmg:-.06}},
 undead:{name:'Undead',line:'Already died once. Did not care for it.',pro:['Heals for 4% of damage dealt','Damage over time is 20% stronger'],con:['Potions heal half as much','Rests 40% slower'],mods:{leech:.04,dot:.2,potion:-.5,rest:-.4}},
 halfling:{name:'Halfling',line:'Small, quiet, and always first to the pantry.',pro:['7% chance to dodge','Rests 40% faster','Potions heal 25% more'],con:['8% less damage'],mods:{dodge:.07,rest:.4,potion:.25,dmg:-.08}},
 darkelf:{name:'Dark elf',line:'Raised underground. Squints at the sun.',pro:['12% more spell damage','5% more critical chance'],con:['8% less health','Shops pay 10% less'],mods:{spell:.12,crit:.05,hp:-.08,sell:-.1}},
 gnome:{name:'Gnome',line:'Reads the manual. Then rewrites it.',pro:['10% more experience','Shops pay 15% more'],con:['14% less health'],mods:{xp:.1,sell:.15,hp:-.14}},
 dragonkin:{name:'Dragonkin',line:'Warm to the touch. Mind the sneezing.',pro:['Breathes fire on every enemy every 12 seconds','10% more armor'],con:['8% less experience'],mods:{breath:1,armor:.1,xp:-.08}},
 minotaur:{name:'Minotaur',line:'Never lost in a maze. Often lost in a shop.',pro:['The first hit of each fight deals triple damage','8% more health'],con:['Attacks 8% slower','Shops pay 15% less'],mods:{opener:2,hp:.08,haste:-.08,sell:-.15}}
};
const UNDEAD=['skeleton','ghoul','ghost','knight','mummy'],SONGS=['march','reel','anthem'];
// school: phys or spell. Every class has its own resource, five abilities and three passives.
const CLASSES={
 warrior:{name:'Warrior',line:'Physical damage up close. Rage builds as you hit and get hit.',school:'phys',res:'Rage',resCol:'#f08a3c',hp:112,hpl:17,pow:8,powl:1.7,armor:14,armorl:4,swing:2,range:'melee',
  abil:[
   {id:'heavy',name:'Heavy strike',lvl:1,cost:25,cd:3,mul:2.1,text:m=>`Hit one enemy for ${m(2.1)} damage.`},
   {id:'bash',name:'Shield bash',lvl:2,cost:15,cd:10,mul:1.1,stun:2,text:m=>`${m(1.1)} damage and a 2 second stun.`},
   {id:'cleave',name:'Cleave',lvl:4,cost:30,cd:6,mul:1.35,aoe:1,text:m=>`${m(1.35)} damage to every enemy.`},
   {id:'shout',name:'Battle shout',lvl:6,cost:0,cd:26,text:(m,r)=>`Gain 25 rage and deal ${20+r*5}% more damage for 10 seconds.`},
   {id:'execute',name:'Finishing blow',lvl:8,cost:35,cd:7,mul:4.2,text:m=>`${m(4.2)} damage. Only works on enemies below 35% health.`},
   {id:'quake',name:'Earthbreaker',lvl:45,cost:20,cd:16,mul:3,aoe:1,stun:1.6,text:m=>`Split the ground under every enemy for ${m(3)} damage and a 1.6 second stun.`},
   {id:'laststand',name:'Last stand',lvl:65,cost:0,cd:60,text:(m,r)=>`Heal 25% of your health. For 10 seconds you deal ${30+r*6}% more damage and take ${50+r*2}% less.`},
   {id:'titan',name:'Titan form',lvl:90,cost:10,cd:60,text:(m,r)=>`For 14 seconds you are a giant: ${35+r*5}% more damage, 20% less taken, and every blow also hits all other enemies for half its damage.`}],
  pass:[{id:'mastery',name:'Sword drill',text:r=>`${r*4}% more physical damage`,mods:{phys:.04}},{id:'hide',name:'Thick hide',text:r=>`${r*8}% more armor and ${r*2}% more health`,mods:{armor:.08,hp:.02}},{id:'second',name:'Second wind',text:r=>`Heal ${r*2}% of your health after each kill`,mods:{killheal:.02}}]},
 archer:{name:'Archer',line:'Steady shots and big criticals. Focus refills on its own.',school:'phys',res:'Focus',resCol:'#b7d558',hp:92,hpl:14.6,pow:9.8,powl:2.35,armor:9,armorl:3.1,swing:1.8,range:'arrow',crit:.06,
  abil:[
   {id:'aimed',name:'Aimed shot',lvl:1,cost:35,cd:4,mul:2.2,shot:'arrow',text:m=>`One careful arrow for ${m(2.2)} damage.`},
   {id:'twin',name:'Twin arrows',lvl:2,cost:25,cd:5,mul:.95,hits:2,shot:'arrow',text:m=>`Two arrows, ${m(.95)} damage each.`},
   {id:'trap',name:'Snare trap',lvl:4,cost:20,cd:12,mul:.7,slow:7,text:m=>`${m(.7)} damage. The enemy attacks 45% slower for 7 seconds.`},
   {id:'volley',name:'Volley',lvl:6,cost:45,cd:8,mul:1.35,aoe:1,shot:'arrow',text:m=>`Arrows rain on every enemy for ${m(1.35)} damage.`},
   {id:'eagle',name:'Eagle eye',lvl:8,cost:10,cd:24,text:(m,r)=>`${25+r*5}% more critical chance for 8 seconds.`},
   {id:'storm',name:'Arrow storm',lvl:45,cost:10,cd:26,text:m=>`For 8 seconds an extra arrow strikes a random enemy twice a second for ${m(.42)} damage.`},
   {id:'comet',name:'Comet arrow',lvl:65,cost:20,cd:24,mul:6.5,shot:'comet',splash:.4,text:m=>`One huge burning arrow for ${m(6.5)} damage. Enemies beside the target take ${m(2.6)}.`},
   {id:'falcon',name:'Star falcon',lvl:90,cost:20,cd:50,tick:{dur:14,every:1,mul:1.15,one:1,crit:1},text:m=>`A falcon of starlight circles you for 14 seconds. Every second it strikes your target for ${m(1.15)} damage, always as a critical.`}],
  pass:[{id:'keen',name:'Keen eye',text:r=>`${r*3}% more critical chance`,mods:{crit:.03}},{id:'barbed',name:'Barbed heads',text:r=>`Criticals deal ${r*12}% more damage`,mods:{critdmg:.12}},{id:'feet',name:'Light feet',text:r=>`${r*2}% chance to dodge and ${r*2}% faster attacks`,mods:{dodge:.02,haste:.02}}]},
 mage:{name:'Mage',line:'Fire, frost and lightning. Huge hits, thin robes.',school:'spell',res:'Mana',resCol:'#66b4f0',hp:78,hpl:10.5,pow:10,powl:2.2,armor:5,armorl:1.6,swing:2.1,range:'spark',
  abil:[
   {id:'firebolt',name:'Firebolt',lvl:1,cost:20,cd:3,mul:1.9,shot:'fire',text:m=>`Fire at one enemy for ${m(1.9)} damage.`},
   {id:'nova',name:'Frost nova',lvl:2,cost:25,cd:11,mul:.8,aoe:1,stun:1.8,text:m=>`${m(.8)} damage to every enemy and freeze them for 1.8 seconds.`},
   {id:'ward',name:'Arcane ward',lvl:4,cost:25,cd:16,text:m=>`A shield that soaks up ${m(3)} damage.`},
   {id:'chain',name:'Chain lightning',lvl:6,cost:30,cd:6,mul:1.5,aoe:1,shot:'bolt',text:m=>`Lightning hits every enemy for ${m(1.5)} damage.`},
   {id:'meteor',name:'Meteor',lvl:8,cost:55,cd:15,mul:3.6,aoe:1,shot:'meteor',text:m=>`Drop a meteor on every enemy for ${m(3.6)} damage.`},
   {id:'stasis',name:'Stop time',lvl:45,cost:0,cd:40,text:(m,r)=>`Every enemy freezes for 3 seconds. You regain ${45+r*5} mana and your other spells are ready again.`},
   {id:'starfall',name:'Starfall',lvl:65,cost:40,cd:32,tick:{dur:6,every:.5,mul:.42},text:m=>`For 6 seconds stars fall on every enemy twice a second for ${m(.42)} damage.`},
   {id:'blackstar',name:'Black star',lvl:90,cost:45,cd:42,tick:{dur:4,every:.5,mul:.5},text:m=>`A black star holds every enemy in place for 3 seconds and tears at them for ${m(.5)} damage twice a second. Then it bursts for ${m(4)}.`}],
  pass:[{id:'mind',name:'Focused mind',text:r=>`${r*4}% more spell damage`,mods:{spell:.04}},{id:'well',name:'Deep well',text:r=>`Mana refills ${r*12}% faster`,mods:{regen:.12}},{id:'kindling',name:'Kindling',text:r=>`${r*2}% critical chance and ${r*6}% critical damage`,mods:{crit:.02,critdmg:.06}}]},
 warlock:{name:'Warlock',line:'Rots enemies slowly while summoned minions do the biting.',school:'spell',res:'Essence',resCol:'#b98af0',hp:84,hpl:11.5,pow:8.6,powl:1.85,armor:6,armorl:1.8,swing:2.3,range:'shadow',
  abil:[
   {id:'blight',name:'Blight',lvl:1,cost:18,cd:2,dot:3,dur:9,text:m=>`Rot one enemy for ${m(3)} damage over 9 seconds.`},
   {id:'imp',name:'Summon imp',lvl:2,cost:30,cd:10,summon:'imp',text:m=>`An imp joins you, throws fire for ${m(.55)} damage and gathers 1.5 essence a second.`},
   {id:'siphon',name:'Siphon life',lvl:4,cost:25,cd:9,dot:2.4,dur:6,leech:.6,text:m=>`Drain ${m(2.4)} damage over 6 seconds. You heal for 60% of it.`},
   {id:'hound',name:'Summon gravehound',lvl:6,cost:40,cd:14,summon:'hound',text:m=>`A bone hound bites for ${m(.7)} damage and draws attacks away from you.`},
   {id:'plague',name:'Plague cloud',lvl:8,cost:45,cd:12,dot:3.4,dur:8,aoe:1,text:m=>`Rot every enemy for ${m(3.4)} damage over 8 seconds.`},
   {id:'rend',name:'Soul rend',lvl:45,cost:30,cd:15,text:(m,r)=>`Every rot, drain and plague on your enemies goes off at once for ${Math.round(125*(1+.14*(Math.max(1,r)-1)))}% of the damage it had left.`},
   {id:'dread',name:'Dread lord',lvl:65,cost:20,cd:50,tick:{dur:16,every:1.6,mul:1.35},text:m=>`A demon rises behind you for 16 seconds and claws every enemy for ${m(1.35)} damage every 1.6 seconds. Nothing can hurt it.`},
   {id:'soulgate',name:'Gate of souls',lvl:90,cost:25,cd:48,tick:{dur:12,every:.75,mul:.75,rand:1,leech:.25},text:m=>`A gate opens for 12 seconds. Lost souls rush out and strike a random enemy for ${m(.75)} damage each. You heal for a quarter of it, and damage over time bonuses count.`}],
  pass:[{id:'rot',name:'Lingering rot',text:r=>`Damage over time is ${r*6}% stronger`,mods:{dot:.06}},{id:'bond',name:'Dark bond',text:r=>`Minions have ${r*8}% more damage and health`,mods:{minion:.08}},{id:'hex',name:'Grim harvest',text:r=>`Heal ${r*2}% of your health and gain ${r*3} essence after each kill`,mods:{killheal:.02,killres:3}},{id:'soul',name:'Soul well',text:r=>`You gain essence ${r*12}% faster`,mods:{regen:.12}}]},
 thief:{name:'Thief',line:'Quick daggers, dirty tricks and lighter pockets for everyone else.',school:'phys',res:'Cunning',resCol:'#f0d264',regen:9.5,hp:98,hpl:15,pow:10,powl:2.35,armor:10,armorl:3,swing:1.5,autoMul:.8,range:'melee',crit:.05,
  abil:[
   {id:'backstab',name:'Backstab',lvl:1,cost:35,cd:4,mul:1.9,fresh:1.5,text:m=>`${m(1.9)} damage, or ${m(2.85)} to an enemy above 80% health.`},
   {id:'cuts',name:'Quick cuts',lvl:2,cost:25,cd:5,mul:.65,hits:3,text:m=>`Three cuts for ${m(.65)} damage each.`},
   {id:'venom',name:'Venom blade',lvl:4,cost:25,cd:9,dot:2.9,dur:8,text:m=>`Poison one enemy for ${m(2.9)} damage over 8 seconds.`},
   {id:'smoke',name:'Smoke bomb',lvl:6,cost:20,cd:22,text:(m,r)=>`Dodge ${35+r*5}% more attacks for 6 seconds.`},
   {id:'knives',name:'Fan of knives',lvl:8,cost:40,cd:8,mul:1.6,aoe:1,shot:'knife',text:m=>`Knives hit every enemy for ${m(1.6)} damage.`},
   {id:'shade',name:'Shadow twin',lvl:45,cost:10,cd:26,text:(m,r)=>`For 10 seconds a shadow copies every blow you land for ${40+r*4}% of its damage.`},
   {id:'deathmark',name:'Death mark',lvl:65,cost:10,cd:30,mul:3,text:(m,r)=>`${m(3)} damage. For 8 seconds every blow you land is a critical, and criticals deal ${r*3}% more.`},
   {id:'stolen',name:'Stolen seconds',lvl:90,cost:25,cd:44,mul:.95,hits:8,text:m=>`Stop every clock in sight. All enemies freeze for 4 seconds while you land 8 stabs of ${m(.95)} damage and empty their pockets.`}],
  pass:[{id:'fingers',name:'Light fingers',text:r=>`Steal a little gold with each kill and find ${r*4}% more loot`,mods:{killgold:1,loot:.04}},{id:'cheap',name:'Cheap shots',text:r=>`${r*2}% more critical chance and ${r*7}% critical damage`,mods:{crit:.02,critdmg:.07}},{id:'nimble',name:'Nimble',text:r=>`${r*2}% chance to dodge and ${r*3}% more damage`,mods:{dodge:.02,phys:.03}}]},
 hunter:{name:'Hunter',line:'A crossbow, a good hat and a wolf that does as it is told.',school:'phys',res:'Instinct',resCol:'#e8a25c',regen:7,hp:94,hpl:14,pow:8,powl:1.7,armor:9,armorl:2.6,swing:2.2,range:'quarrel',crit:.02,
  abil:[
   {id:'bolt',name:'Heavy bolt',lvl:1,cost:30,cd:4,mul:1.9,shot:'quarrel',text:m=>`A crossbow bolt for ${m(1.9)} damage.`},
   {id:'wolf',name:'Call wolf',lvl:1,cost:20,cd:12,summon:'wolf',text:m=>`Your wolf bites for ${m(.5)} damage and takes some of the hits meant for you.`},
   {id:'command',name:'Go for the throat',lvl:4,cost:25,cd:7,mul:2.2,pet:1,text:m=>`Your wolf leaps in for ${m(2.2)} damage. Needs the wolf at your side.`},
   {id:'blast',name:'Blast bolt',lvl:6,cost:40,cd:8,mul:1.4,aoe:1,shot:'quarrel',text:m=>`An exploding bolt hits every enemy for ${m(1.4)} damage.`},
   {id:'frenzy',name:'Pack howl',lvl:8,cost:20,cd:24,text:(m,r)=>`You and your wolf attack ${35+r*5}% faster for 10 seconds, and the wolf heals by half.`},
   {id:'stampede',name:'Wild stampede',lvl:45,cost:15,cd:18,mul:1.2,hits:3,aoe:1,text:m=>`A whole pack runs through every enemy, three times, for ${m(1.2)} damage each.`},
   {id:'spiritbear',name:'Spirit bear',lvl:65,cost:30,cd:55,tick:{dur:16,every:2,mul:1.15},text:(m,r)=>`A giant spirit bear fights beside you for 16 seconds. It swipes every enemy for ${m(1.15)} damage every 2 seconds, and you take ${25+r}% less damage.`},
   {id:'alpha',name:'Great alpha',lvl:90,cost:25,cd:55,text:(m,r)=>`Your wolf returns as a giant for 14 seconds. It can't be hurt, it guards you, and each bite hits every enemy for ${(2.5*(1+.14*(Math.max(1,r)-1))).toFixed(1)} times its damage.`}],
  pass:[{id:'beast',name:'Beast bond',text:r=>`Your wolf has ${r*9}% more damage and health`,mods:{minion:.09}},{id:'steady',name:'Steady aim',text:r=>`${r*3}% more physical damage and ${r}% critical chance`,mods:{phys:.03,crit:.01}},{id:'dressing',name:'Field dressing',text:r=>`You and your wolf heal ${r*2}% of your health after each kill`,mods:{killheal:.02}}]},
 cleric:{name:'Cleric',line:'Heals, shields, and holy light that the undead cannot stand.',school:'spell',res:'Faith',resCol:'#f6e08a',regen:6,hp:96,hpl:13.5,pow:9,powl:2,armor:11,armorl:3,swing:2.1,range:'holy',
  abil:[
   {id:'smite',name:'Smite',lvl:1,cost:22,cd:3.2,mul:2,holy:1,shot:'holy',text:m=>`Holy light for ${m(2)} damage. 50% more against the undead.`},
   {id:'light',name:'Healing light',lvl:2,cost:25,cd:9,heal:.16,healr:.02,text:(m,r)=>`Heal ${16+r*2}% of your health.`},
   {id:'aegis',name:'Guardian light',lvl:4,cost:25,cd:15,shield:3.2,text:m=>`A shield that soaks up ${m(3.2)} damage.`},
   {id:'hallow',name:'Hallowed ground',lvl:6,cost:35,cd:11,dot:2.6,dur:6,aoe:1,leech:.35,text:m=>`Burn every enemy for ${m(2.6)} damage over 6 seconds. You heal for 35% of it.`},
   {id:'judge',name:'Judgment',lvl:8,cost:50,cd:15,mul:2.7,aoe:1,stun:1.6,holy:1,text:m=>`${m(2.7)} damage to every enemy and a 1.6 second stun. 50% more against the undead.`},
   {id:'mercy',name:'Saving grace',lvl:45,cost:10,cd:45,mul:2.6,aoe:1,holy:1,text:m=>`${m(2.6)} holy damage to every enemy. For 20 seconds, a blow that would knock you out heals you to half health instead.`},
   {id:'dawnwings',name:'Wings of dawn',lvl:65,cost:20,cd:50,text:(m,r)=>`Heal 25% of your health. For 12 seconds you deal ${25+r*6}% more damage and heal 2% of your health every second.`},
   {id:'sanctuary',name:'Sanctuary',lvl:90,cost:20,cd:46,text:m=>`Nothing can hurt you for 6 seconds, and you heal 4% of your health every second. Then the light bursts for ${m(6.5)} holy damage to every enemy.`}],
  pass:[{id:'devote',name:'Devotion',text:r=>`${r*4}% more spell damage`,mods:{spell:.04}},{id:'bless',name:'Blessed armor',text:r=>`${r*3}% more health and ${r*5}% more armor`,mods:{hp:.03,armor:.05}},{id:'grace',name:'Grace',text:r=>`Your healing is ${r*8}% stronger and you gain faith ${r*4}% faster`,mods:{heal:.08,regen:.04}}]},
 bard:{name:'Bard',line:'Songs that keep playing, stack up, and end in a very loud finish.',school:'spell',res:'Rhythm',resCol:'#f59ac4',regen:7,hp:92,hpl:13.8,pow:9.2,powl:1.95,armor:10,armorl:3,swing:1.9,range:'note',crit:.02,
  abil:[
   {id:'chord',name:'Power chord',lvl:1,cost:25,cd:3.4,mul:1.9,shot:'note',text:m=>`A blast of sound for ${m(1.9)} damage.`},
   {id:'march',name:'Battle march',lvl:2,cost:20,cd:14,song:20,text:(m,r)=>`A song: ${15+r*3}% more damage for 20 seconds. Songs play together.`},
   {id:'lull',name:'Lullaby',lvl:4,cost:25,cd:14,mul:.7,aoe:1,stun:2,text:m=>`${m(.7)} damage to every enemy and puts them to sleep for 2 seconds.`},
   {id:'reel',name:'Lively reel',lvl:6,cost:20,cd:14,song:20,text:(m,r)=>`A song: ${16+r*4}% faster attacks and 20% faster rhythm for 20 seconds.`},
   {id:'finale',name:'Grand finale',lvl:8,cost:50,cd:13,mul:1.7,per:1,aoe:1,text:m=>`${m(1.7)} damage to every enemy, plus ${m(1)} for each song playing.`},
   {id:'anthem',name:'Anthem of heroes',lvl:45,cost:20,cd:14,song:20,text:(m,r)=>`A third song: ${12+r*2}% more critical chance, and you heal 1% of your health every second for 20 seconds.`},
   {id:'showstopper',name:'Showstopper',lvl:65,cost:30,cd:45,mul:4.4,aoe:1,text:m=>`${m(4.4)} damage to every enemy, and all three of your songs start playing at once.`},
   {id:'legend',name:'Song of legends',lvl:90,cost:20,cd:55,text:(m,r)=>`For 16 seconds every damaging song or chord sounds again at ${42+r*3}% strength, and your abilities are ready 30% sooner.`}],
  pass:[{id:'pitch',name:'Perfect pitch',text:r=>`${r*4}% more spell damage`,mods:{spell:.04}},{id:'crowd',name:'Crowd pleaser',text:r=>`${r*2}% more experience and ${r*4}% more loot`,mods:{xp:.02,loot:.04}},{id:'encore',name:'Encore',text:r=>`Songs last ${r*2} seconds longer, and you heal ${r*1.5}% of your health after each kill`,mods:{song:2,killheal:.015}}]},
 monk:{name:'Monk',line:'Fast fists. Build a chain of hits, then spend it on one big blow.',school:'phys',res:'Chi',resCol:'#7fe0c0',regen:8.5,hp:100,hpl:15,pow:9.2,powl:2.05,armor:10,armorl:2.9,swing:1.15,autoMul:.6,chain:1,range:'melee',crit:.03,
  abil:[
   {id:'flurry',name:'Flurry',lvl:1,cost:25,cd:4,mul:.62,hits:3,link:3,text:m=>`Three punches for ${m(.62)} damage each. Adds 3 to your chain.`},
   {id:'palm',name:'Thunder palm',lvl:2,cost:15,cd:5,mul:.9,per:.5,finish:1,stun:1,text:m=>`Finisher: ${m(.9)} damage plus ${m(.5)} for each hit in your chain, and a 1 second stun.`},
   {id:'calm',name:'Inner calm',lvl:4,cost:10,cd:15,heal:.1,healr:.015,link:3,text:(m,r)=>`Heal ${Math.round(10+r*1.5)}% of your health and add 3 to your chain.`},
   {id:'kick',name:'Whirling kick',lvl:6,cost:30,cd:7,mul:1.4,aoe:1,link:1,text:m=>`Kick every enemy for ${m(1.4)} damage. Adds 1 to your chain.`},
   {id:'fists',name:'Hundred fists',lvl:8,cost:45,cd:12,mul:1.4,per:.95,finish:1,text:m=>`Finisher: ${m(1.4)} damage plus ${m(.95)} for each hit in your chain.`},
   {id:'balance',name:'Perfect balance',lvl:45,cost:0,cd:28,text:(m,r)=>`Your chain fills at once and you gain ${35+r*5} chi. For 8 seconds finishers do not use up your chain.`},
   {id:'dragonsoul',name:'Dragon soul',lvl:65,cost:30,cd:40,mul:3.2,aoe:1,stun:1.2,text:(m,r)=>`A jade dragon tears through every enemy for ${m(3.2)} damage and a 1.2 second stun. For 8 seconds you attack ${35+r*4}% faster and heal for 10% of your damage.`},
   {id:'heaven',name:'Fist of heaven',lvl:90,cost:35,cd:23,mul:3,per:1.6,finish:1,stun:2,splash:.5,text:m=>`Finisher: ${m(3)} damage plus ${m(1.6)} for each hit in your chain, and a 2 second stun. Everyone else takes half.`}],
  pass:[{id:'iron',name:'Iron body',text:r=>`${r*6}% more armor and ${r*1.5}% chance to dodge`,mods:{armor:.06,dodge:.015}},{id:'hands',name:'Quick hands',text:r=>`${r*3}% faster attacks and ${r}% critical chance`,mods:{haste:.03,crit:.01}},{id:'momentum',name:'Momentum',text:r=>`Each hit in your chain adds ${r}% damage`,mods:{chain:.01}}]}
};
// At level 30 every hero picks one of two paths. mods join the hero's own, boost makes single abilities stronger, cd shortens a cooldown.
const PATH_LVL=30,PATHS={
 warrior:[{id:'bulwark',name:'Bulwark',line:'A wall with a sword behind it.',pro:['Take 15% less damage','12% more health','Shield bash hits 60% harder and is ready 3 seconds sooner'],mods:{guard:.15,hp:.12},boost:{bash:1.6},cd:{bash:3}},{id:'berserker',name:'Berserker',line:'Defense is for people who miss.',pro:['12% more damage','6% more critical chance','Heal for 3% of the damage you deal'],mods:{dmg:.12,crit:.06,leech:.03}}],
 archer:[{id:'sniper',name:'Sharpshooter',line:'One arrow, one problem fewer.',pro:['Aimed shot hits 50% harder','Comet arrow hits 30% harder','Criticals deal 25% more damage'],mods:{critdmg:.25},boost:{aimed:1.5,comet:1.3}},{id:'tempest',name:'Tempest',line:'Why send one arrow when you have forty?',pro:['10% faster attacks','Twin arrows and Volley hit 35% harder','Arrow storm hits 40% harder'],mods:{haste:.1},boost:{twin:1.35,volley:1.35,storm:1.4}}],
 mage:[{id:'pyre',name:'Pyromancer',line:'Everything looks better on fire.',pro:['Firebolt hits 45% harder','Meteor hits 35% harder','5% more critical chance'],mods:{crit:.05},boost:{firebolt:1.45,meteor:1.35}},{id:'rime',name:'Frostweaver',line:'Calm, cold and very hard to reach.',pro:['Take 12% less damage','Arcane ward soaks up 50% more','Chain lightning hits 25% harder','Frost nova is ready 3 seconds sooner'],mods:{guard:.12},boost:{ward:1.5,chain:1.25,nova:1.25},cd:{nova:3}}],
 warlock:[{id:'defiler',name:'Defiler',line:'Rot first, questions later.',pro:['Damage over time is 28% stronger','Gain essence 10% faster'],mods:{dot:.28,regen:.1}},{id:'conjurer',name:'Conjurer',line:'Never does anything alone.',pro:['Minions have 45% more damage and health','10% more health','Dread lord hits 25% harder'],mods:{minion:.45,hp:.1},boost:{dread:1.25}}],
 thief:[{id:'assassin',name:'Assassin',line:'You will not hear it coming.',pro:['Backstab hits 50% harder','5% more critical chance','Venom blade is 25% stronger'],mods:{crit:.05},boost:{backstab:1.5,venom:1.25}},{id:'trickster',name:'Trickster',line:'Lucky, slippery and slightly richer.',pro:['8% chance to dodge','20% more loot','Fan of knives and Quick cuts hit 30% harder'],mods:{dodge:.08,loot:.2},boost:{knives:1.3,cuts:1.3}}],
 hunter:[{id:'packlord',name:'Pack leader',line:'The wolf does the work. You do the pointing.',pro:['Your wolf has 45% more damage and health','Go for the throat hits 35% harder','Wild stampede hits 25% harder'],mods:{minion:.45},boost:{command:1.35,stampede:1.25}},{id:'trapper',name:'Heavy crossbow',line:'Bigger bolts. Fewer problems.',pro:['Heavy bolt hits 45% harder','Blast bolt hits 40% harder','4% more critical chance'],mods:{crit:.04},boost:{bolt:1.45,blast:1.4}}],
 cleric:[{id:'dawnblade',name:'Dawnblade',line:'The light also has an edge.',pro:['10% more spell damage','Smite hits 35% harder','Judgment hits 25% harder'],mods:{spell:.1},boost:{smite:1.35,judge:1.25}},{id:'lightkeeper',name:'Lightkeeper',line:'Nobody falls on your watch.',pro:['Your healing and shields are 35% stronger','12% more health','Heal 3% of your health after each kill','Hallowed ground is 30% stronger'],mods:{heal:.35,hp:.12,killheal:.03},boost:{hallow:1.3}}],
 bard:[{id:'warsinger',name:'War singer',line:'The front row should wear helmets.',pro:['8% more damage','Power chord hits 35% harder','Grand finale hits 25% harder'],mods:{dmg:.08},boost:{chord:1.35,finale:1.25}},{id:'charmer',name:'Charmer',line:'They stop fighting to listen.',pro:['Take 10% less damage','Lullaby is ready 4 seconds sooner and hits twice as hard','Songs last 8 seconds longer','Heal 3% of your health after each kill'],mods:{guard:.1,song:8,killheal:.03},boost:{lull:2},cd:{lull:4}}],
 monk:[{id:'tigerfist',name:'Tiger fist',line:'Hit it. Then hit it again.',pro:['Flurry hits 35% harder','Hundred fists hits 25% harder','4% more critical chance'],mods:{crit:.04},boost:{flurry:1.35,fists:1.25}},{id:'stillwater',name:'Still water',line:'Moves last. Lands first.',pro:['6% chance to dodge','Take 10% less damage','Inner calm heals 50% more','Thunder palm hits 35% harder'],mods:{dodge:.06,guard:.1},boost:{palm:1.35,calm:1.5}}]};
// ---------- adventuring parties: what each class does when it hunts beside another hero ----------
// pull is how often monsters pick this one; every, mul, aoe and the rest describe its special move
const PARTY_LVL=[10,30],ALLY={
 warrior:{every:6,mul:1.5,aoe:1,pull:1.7,guard:.7,move:'Cleave',does:'Draws attacks away from the others'},
 archer:{every:4.5,mul:2.5,pull:.5,shot:'arrow',move:'Aimed shot',does:'Heavy shots at one enemy'},
 mage:{every:6,mul:1.7,aoe:1,pull:.5,shot:'bolt',move:'Chain lightning',does:'Lightning that hits every enemy'},
 warlock:{every:6,dot:3.4,dur:8,pull:.5,shot:'shadow',move:'Blight',does:'Rots enemies one after another'},
 thief:{every:4.5,mul:2.3,pull:.5,perk:{loot:.1},move:'Backstab',does:'10% more loot for the party'},
 hunter:{every:5,mul:2.4,pull:.5,shot:'quarrel',perk:{xp:.08},move:'Heavy bolt',does:'Tracks prey: 8% more experience for you'},
 cleric:{every:5,mul:1.9,heal:.14,pull:.6,shot:'holy',move:'Healing light',does:'Heals whoever is hurt the most'},
 bard:{every:6,mul:1.8,pull:.5,shot:'note',perk:{dmg:.08},move:'Power chord',does:'8% more damage for you'},
 monk:{every:6,mul:1.7,stun:1,pull:.8,move:'Thunder palm',does:'Stuns the enemy you fight'}};
const CHAIN_MAX=5;
// health and damage are shares of the hero's own; pull is the chance to draw an attack
const MINIONS={imp:{name:'imp',hp:.4,mul:.55,spd:1.7,pull:.15},hound:{name:'gravehound',hp:.75,mul:.7,spd:1.9,pull:.45},wolf:{name:'wolf',hp:.7,mul:.5,spd:1.6,pull:.35}};
const ZONES=[{id:'fields',name:'Mossgate fields'},{id:'caves',name:'Dripstone caves'},{id:'fen',name:'Sunken Fen'},{id:'grave',name:'Mournhill graveyard'},{id:'pass',name:'Whitefang Pass'},{id:'sands',name:'Sunscorch Ruins'},{id:'gloam',name:'Gloamwood'},{id:'peak',name:'Cinder Peak'},{id:'city',name:'Drowned City'},{id:'sky',name:'Skyreach'},{id:'fair',name:'Midnight Carnival'},{id:'gears',name:'Gearfall'},{id:'edge',name:'Edge of the World'}];
const ITEMS={ // things you sell
 prizeticket:{name:'Prize ticket',val:92000,icon:'gems'},mimictooth:{name:'Painted tooth',val:118000,icon:'gems'},jackpot:{name:'Jackpot cup',val:270000,icon:'gems'},puppetstring:{name:'Puppet string',val:128000,icon:'gems'},porcelain:{name:'Porcelain cheek',val:165000,icon:'gems'},velvet:{name:'Stage velvet',val:370000,icon:'gems'},torchstub:{name:'Warm torch stub',val:88000,icon:'gems'},jesterbell:{name:'Jester bell',val:112000,icon:'gems'},firepowder:{name:'Fire powder',val:255000,icon:'gems'},whipend:{name:'Whip end',val:330000,icon:'gems'},goldbutton:{name:'Moon button',val:430000,icon:'gems'},moonlantern:{name:'Moon lantern',val:900000,icon:'gems'},tincog:{name:'Tin cog',val:118000,icon:'gems'},windkey:{name:'Winding key',val:152000,icon:'gems'},springcoil:{name:'Mainspring',val:345000,icon:'gems'},spiderleg2:{name:'Brass spider leg',val:185000,icon:'gems'},greenglass:{name:'Seeing glass',val:235000,icon:'gems'},finetools:{name:'Fine tools',val:530000,icon:'gems'},valve:{name:'Steam valve',val:215000,icon:'gems'},coalheart:{name:'Glowing coal',val:275000,icon:'gems'},bullhorn:{name:'Brass horn',val:620000,icon:'gems'},clockhand:{name:'Clock hand',val:560000,icon:'gems'},goldgear:{name:'Golden gear',val:720000,icon:'gems'},hourglass:{name:'Restless hourglass',val:1500000,icon:'gems'},voidwisp:{name:'Bottled dark',val:150000,icon:'gems'},nighthorn:{name:'Tiny night horn',val:192000,icon:'gems'},emptystone:{name:'Hollow stone',val:440000,icon:'gems'},staroil:{name:'Starlight oil',val:300000,icon:'gems'},mantascale:{name:'Night scale',val:385000,icon:'gems'},swallowedstar:{name:'Swallowed star',val:870000,icon:'gems'},mirrorshard:{name:'Mirror shard',val:350000,icon:'gems'},blankface:{name:'Blank face',val:450000,icon:'gems'},silverdust:{name:'Silver dust',val:1010000,icon:'gems'},voidscale:{name:'Scale of night',val:900000,icon:'gems'},whitehorn:{name:'Broken white horn',val:1160000,icon:'gems'},blacksun:{name:'Little black sun',val:2450000,icon:'gems'},
 grandprize:{name:'The grand prize',val:3400000,icon:'crown',rare:1},primamask:{name:'Mask of the prima donna',val:4200000,icon:'crown',rare:1},cinderhat:{name:'Cinderhands\' hat',val:5200000,icon:'crown',rare:1},midnighthat:{name:'Mister Midnight\'s hat',val:7400000,icon:'crown',rare:1},tinmedal:{name:'The colonel\'s medal',val:6000000,icon:'crown',rare:1},brassheart:{name:'Heart of Mainspring',val:7400000,icon:'crown',rare:1},pressurecrown:{name:'Cracked pressure gauge',val:9200000,icon:'crown',rare:1},wardencrown:{name:'Crown of the last hour',val:13000000,icon:'crown',rare:1},voidheart:{name:'Heart of the dark',val:10000000,icon:'crown',rare:1},starmaw:{name:'Ring of starlight teeth',val:12500000,icon:'crown',rare:1},echoblade:{name:'Your other sword',val:16000000,icon:'crown',rare:1},lasthalo:{name:'The broken halo',val:25000000,icon:'crown',rare:1},
 turnipleaf:{name:'Turnip greens',val:7,icon:'gems'},turnip:{name:'Fat turnip',val:10,icon:'gems'},giantseed:{name:'Golden seed',val:24,icon:'gems'},foxtail:{name:'Fox tail',val:15,icon:'gems'},stolenpurse:{name:'Stolen purse',val:22,icon:'gems'},lockpick:{name:'Iron thumb ring',val:40,icon:'gems'},beewing:{name:'Clear wing',val:12,icon:'gems'},beestinger:{name:'Amber stinger',val:18,icon:'gems'},royaljelly:{name:'Royal jelly',val:42,icon:'gems'},
 turnipcrown:{name:'The turnip crown',val:110,icon:'crown',rare:1},foxmask:{name:'The highway mask',val:210,icon:'crown',rare:1},queencrown:{name:'Honeycomb crown',val:260,icon:'crown',rare:1},
 feather:{name:'Speckled feather',val:2},egg:{name:'Fresh egg',val:3},drumstick:{name:'Drumstick',val:5},
 rattail:{name:'Rat tail',val:5},cheese:{name:'Stolen cheese',val:7},ring:{name:'Gnawed ring',val:16},
 bristle:{name:'Bristle hide',val:9},tusk:{name:'Boar tusk',val:12},ham:{name:'Wild ham',val:17},
 claw:{name:'Bear claw',val:20},pelt:{name:'Thick pelt',val:28},honey:{name:'Raided honeypot',val:38},
 wing:{name:'Bat wing',val:24},fangs:{name:'Needle fang',val:30},mushroom:{name:'Glowcap',val:46},
 silk:{name:'Silk bundle',val:36},spiderleg:{name:'Spider leg',val:48},venomsac:{name:'Venom sac',val:72,icon:'flask'},
 lscale:{name:'Lizard scale',val:52},tongue:{name:'Lizard tongue',val:66},gland:{name:'Ember gland',val:104},
 lantern:{name:'Miner\'s lantern',val:58},pick:{name:'Bent pickaxe',val:76},gems:{name:'Raw gems',val:150},
 nightear:{name:'Old Flitter\'s fang',val:700,icon:'fangs',rare:1},broodeye:{name:'Broodmother\'s eyes',val:950,icon:'eyes',rare:1},kingscale:{name:'The king\'s scale',val:1300,icon:'lscale',rare:1},helm:{name:'Foreman\'s strongbox',val:1800,icon:'gems',rare:1},
 jelly:{name:'Bog jelly',val:105},slimecore:{name:'Slime core',val:140},bogpearl:{name:'Bog pearl',val:270},
 toadleg:{name:'Toad leg',val:135},toadskin:{name:'Warty skin',val:175},toadstone:{name:'Toadstone',val:360},
 wispdust:{name:'Wisp dust',val:120},coldflame:{name:'Cold flame',val:165},bottled:{name:'Bottled light',val:380},
 trollhide:{name:'Troll hide',val:380},trolltusk:{name:'Troll tusk',val:480},mossheart:{name:'Mossy heart',val:980},
 bone:{name:'Old bone',val:180},rustblade:{name:'Rusted blade',val:240},oldcoin:{name:'Burial coin',val:560},
 ghoulclaw:{name:'Ghoul claw',val:330},shroud:{name:'Torn shroud',val:430},locket:{name:'Silver locket',val:960},
 ectoplasm:{name:'Ectoplasm',val:370},gravecandle:{name:'Grave candle',val:470},veil:{name:'Mourning veil',val:1050},
 boneplate:{name:'Bone plate',val:980},blackspur:{name:'Black spur',val:1250},cryptkey:{name:'Crypt key',val:2500},
 gloopcrown:{name:'Swallowed crown',val:2800,icon:'crown',rare:1},croakgem:{name:'Croak\'s jewel',val:3600,icon:'toadstone',rare:1},drownedlight:{name:'The drowned lantern',val:4600,icon:'lantern',rare:1},mudcrown:{name:'Crown of roots',val:7500,icon:'mossheart',rare:1},
 captainskull:{name:'The captain\'s skull',val:8000,icon:'hex',rare:1},gravespade:{name:'Gravedigger\'s spade',val:9500,rare:1},palering:{name:'Pale wedding ring',val:12000,icon:'ring',rare:1},marrowcrown:{name:'Marrow\'s crown',val:18000,icon:'crown',rare:1},
 frostfur:{name:'Frosted fur',val:620,icon:'pelt'},icefang:{name:'Ice fang',val:820,icon:'fangs'},snowgem:{name:'Snow crystal',val:1900,icon:'gems'},
 quill:{name:'Storm quill',val:1050,icon:'feather'},talon:{name:'Harpy talon',val:1380,icon:'claw'},stormegg:{name:'Speckled storm egg',val:3100,icon:'egg'},
 rime:{name:'Living rime',val:1200,icon:'coldflame'},icecloak:{name:'Frozen cloak',val:1580,icon:'shroud'},frozentear:{name:'Frozen tear',val:3500,icon:'bogpearl'},
 yetifur:{name:'Yeti fur',val:3000,icon:'pelt'},yetihorn:{name:'Yeti horn',val:3900,icon:'tusk'},heartice:{name:'Heart of ice',val:7800,icon:'mossheart'},
 alphafang:{name:'The night wolf\'s fang',val:24000,icon:'fangs',rare:1},stormcrown:{name:'Crimson queen\'s plume',val:29000,icon:'feather',rare:1},hollowcrown:{name:'The hollow king\'s crown',val:36000,icon:'crown',rare:1},grandhorn:{name:'Old Grudge\'s horn',val:56000,icon:'tusk',rare:1},
 stinger:{name:'Scorpion stinger',val:1700},chitin:{name:'Black chitin',val:2200},amber:{name:'Desert amber',val:5000,icon:'gland'},
 linen:{name:'Tomb linen',val:2900,icon:'shroud'},scarab:{name:'Blue scarab',val:3700},ankh:{name:'Golden ankh',val:8200},
 wormtooth:{name:'Worm tooth',val:3400,icon:'fangs'},wormhide:{name:'Worm plate',val:4300,icon:'lscale'},sandpearl:{name:'Sand pearl',val:9500,icon:'bogpearl'},
 smoke2:{name:'Bottled smoke',val:7800,icon:'coldflame'},bracer:{name:'Djinn bracer',val:9800,icon:'ring'},wish:{name:'Unspent wish',val:20000,icon:'wispdust'},
 queenbarb:{name:'Queen Barb\'s stinger',val:64000,icon:'stinger',rare:1},deathmask:{name:'The pharaoh\'s mask',val:78000,icon:'anubis',rare:1},oldmaw:{name:'Skull from the old maw',val:95000,icon:'sandskull',rare:1},lamplord:{name:'The lamp lord\'s lamp',val:150000,icon:'lamp',rare:1},
 spores:{name:'Jar of spores',val:4600,icon:'plague'},capslice:{name:'Purple cap',val:6000,icon:'mushroom'},glowgill:{name:'Glowing gill',val:13500,icon:'wispdust'},
 heartwood:{name:'Heartwood',val:7200,icon:'mossheart'},sapamber:{name:'Amber sap',val:9200,icon:'gland'},blossom:{name:'Living blossom',val:20500},
 shadowhide:{name:'Shadow hide',val:8600,icon:'pelt'},antler:{name:'Silver antler',val:11000},moontear:{name:'Moon tear',val:24500,icon:'bogpearl'},
 rotbark:{name:'Rotwood bark',val:20000,icon:'lscale'},shelfcap:{name:'Shelf mushroom',val:25500,icon:'mushroom'},oldroot:{name:'Root of the first tree',val:52000,icon:'mossheart'},
 impash:{name:'Imp ash',val:12000,icon:'kindling'},impwing:{name:'Singed wing',val:15500,icon:'wing'},emberjar:{name:'Bottled ember',val:35000,icon:'gland'},
 magmaclaw:{name:'Magma claw',val:19000,icon:'claw'},slag:{name:'Cooling slag',val:24000,icon:'gems'},firecore:{name:'Fire core',val:54000,icon:'gland'},
 obsidian:{name:'Obsidian shard',val:23000,icon:'gems'},golemfist:{name:'Golem knuckle',val:29000,icon:'iron'},darkgem:{name:'Heart of glass',val:65000,icon:'charm'},
 dragonscale:{name:'Dragon scale',val:56000,icon:'lscale'},dragonhorn:{name:'Dragon horn',val:72000,icon:'tusk'},dragonegg:{name:'Warm egg',val:150000,icon:'egg'},
 puffcrown:{name:'Old Puffer\'s cap',val:170000,icon:'mushroom',rare:1},thornheart:{name:'The thorn mother\'s heart',val:210000,icon:'blossom',rare:1},nightantler:{name:'Nightcrown\'s antler',val:260000,icon:'antler',rare:1},rotcrown:{name:'Grandfather Rot\'s ring',val:420000,icon:'ring',rare:1},
 bluefire:{name:'Blue flame that never dies',val:450000,icon:'coldflame',rare:1},furnaceheart:{name:'Furnace\'s heart',val:560000,icon:'gland',rare:1},blackmirror:{name:'A piece of the black mirror',val:680000,icon:'gems',rare:1},emberheart:{name:'The Ember Dragon\'s heart',val:1500000,icon:'dragonhead',rare:1},
 coralshard:{name:'Pink coral',val:21000,icon:'gems'},crabclaw:{name:'Reef crab claw',val:27000,icon:'gems'},bluepearl:{name:'Blue pearl',val:61000,icon:'gems'},sirenscale:{name:'Siren scale',val:33000,icon:'gems'},harpstring:{name:'Little silver harp',val:42000,icon:'gems'},songshell:{name:'Singing shell',val:95000,icon:'gems'},lurelight:{name:'Lure light',val:40000,icon:'gems'},anglertooth:{name:'Angler\'s molar',val:51000,icon:'gems'},blackpearl:{name:'Black pearl',val:114000,icon:'gems'},inksac:{name:'Ink sac',val:98000,icon:'gems'},sucker:{name:'Curled tentacle',val:126000,icon:'gems'},sunkengold:{name:'Sunken gold',val:262000,icon:'gems'},cloudpuff:{name:'Bottled cloud',val:37000,icon:'gems'},sparkcore:{name:'Spark core',val:47000,icon:'gems'},raindrop:{name:'Everlasting raindrop',val:107000,icon:'gems'},griffinfeather:{name:'Griffin feather',val:58000,icon:'gems'},griffintalon:{name:'Golden beak',val:74000,icon:'gems'},skyegg:{name:'Sky egg',val:166000,icon:'gems'},starplate:{name:'Star plate',val:70000,icon:'gems'},starsteel:{name:'Bar of star steel',val:89000,icon:'gems'},moonlace:{name:'Cloth of night',val:200000,icon:'gems'},phoenixash:{name:'Warm ash',val:170000,icon:'gems'},phoenixplume:{name:'Burning plume',val:220000,icon:'gems'},sunstone:{name:'Sunstone',val:460000,icon:'gems'},
 coralcrown:{name:'Coral crown',val:800000,icon:'crown',rare:1},sirenharp:{name:'Lady Undertow\'s harp',val:980000,icon:'crown',rare:1},deeplantern:{name:'The angler\'s anchor',val:1200000,icon:'crown',rare:1},krakencrown:{name:'The drowned king\'s crown',val:1700000,icon:'crown',rare:1},thunderheart:{name:'Heart of the storm',val:1400000,icon:'crown',rare:1},griffincrest:{name:'The Windmother\'s crest',val:1700000,icon:'crown',rare:1},starblade:{name:'Blade of the first star',val:2100000,icon:'crown',rare:1},phoenixheart:{name:'The dawn\'s heart',val:3000000,icon:'crown',rare:1},
 goldfeather:{name:'Golden tail feather',val:45,icon:'feather',rare:1},ratcrown:{name:'Rat king\'s crown',val:110,icon:'crown',rare:1},splittusk:{name:'Splittusk\'s tusk',val:240,icon:'tusk',rare:1},grandclaw:{name:'Grandmother\'s claw',val:480,icon:'trophy',rare:1}
};
const GROUNDS=[
 {id:'chicken',name:'Chicken yard',mob:'Chicken',lv:[1,2],hp:24,dmg:2.2,spd:2.1,pack:[1,3],xp:7,drops:[['feather',.5],['egg',.35],['drumstick',.16]],gear:.055,elite:{name:'The golden hen',item:'goldfeather'},need:0,text:'Loud, but mostly harmless.'},
 {id:'rat',name:'Old mill',mob:'Rat',lv:[2,4],hp:38,dmg:4.4,spd:1.7,pack:[1,3],xp:12,drops:[['rattail',.5],['cheese',.3],['ring',.08]],gear:.06,elite:{name:'The rat king',item:'ratcrown'},need:15,text:'They come in threes and bite quickly.'},
 {id:'turnip',early:1,make:'head',name:'Turnip patch',mob:'Turnip',lv:[3,5],hp:92,dmg:9,spd:2.1,pack:[1,2],xp:29,drops:[['turnipleaf',.5],['turnip',.34],['giantseed',.12]],gear:.09,elite:{name:'The turnip king',item:'turnipcrown'},need:20,burrow:1.7,text:'Digs itself in when it feels like it, then pops up right under you.'},
 {id:'boar',name:'Bramble thicket',mob:'Boar',lv:[4,6],hp:135,dmg:14,spd:2.3,pack:[1,2],xp:34,drops:[['bristle',.5],['tusk',.35],['ham',.2]],gear:.1,elite:{name:'Old Splittusk',item:'splittusk'},need:20,charge:1,text:'Every few seconds a boar charges for double damage.'},
 {id:'fox',early:1,make:'charm',name:'Old crossroads',mob:'Fox bandit',lv:[5,7],hp:300,dmg:22,spd:2,pack:[1,1],xp:98,drops:[['foxtail',.5],['stolenpurse',.32],['lockpick',.14]],gear:.18,elite:{name:'The highway fox',item:'foxmask'},need:20,pilfer:.45,flee:8,text:'Steals a few coins with every hit, then runs. Beat it in time and it drops double.'},
 {id:'bee',early:1,make:'boots',name:'Clover meadow',mob:'Bumblebee',many:'bumblebees',lv:[6,8],hp:178,dmg:17,spd:1.9,pack:[1,3],xp:74,drops:[['beewing',.5],['beestinger',.32],['royaljelly',.13]],gear:.1,elite:{name:'Queen Hummeline',item:'queencrown'},need:15,sting:.09,text:'Every sting makes the next one hurt a little more.'},
 {id:'bear',name:'Honey den',mob:'Bear',lv:[7,9],hp:470,dmg:36,spd:2.4,pack:[1,1],xp:215,drops:[['claw',.45],['pelt',.4],['honey',.22]],gear:.2,elite:{name:'Grandmother bear',item:'grandclaw'},need:25,enrage:1,text:'Below 30% health a bear attacks much faster.'},
 {id:'bat',zone:'caves',name:'Echo cave',mob:'Bat',lv:[10,12],hp:300,dmg:21,spd:1.6,pack:[2,3],xp:172,drops:[['wing',.45],['fangs',.3],['mushroom',.12]],gear:.1,elite:{name:'Old Flitter',item:'nightear'},need:30,drain:1.2,text:'Bats heal themselves with every bite.'},
 {id:'spider',zone:'caves',name:'Silk gallery',mob:'Giant spider',lv:[12,14],hp:780,dmg:42,spd:2.1,pack:[1,2],xp:360,drops:[['silk',.5],['spiderleg',.35],['venomsac',.15]],gear:.14,elite:{name:'The broodmother',item:'broodeye'},need:50,venom:1,text:'A bite can poison you for a few seconds.'},
 {id:'lizard',zone:'caves',name:'Steam pools',mob:'Cave lizard',lv:[15,17],hp:1150,dmg:60,spd:2.4,pack:[1,2],xp:560,drops:[['lscale',.5],['tongue',.3],['gland',.16]],gear:.15,elite:{name:'King Scald',item:'kingscale'},need:60,regrow:.012,text:'Lizards slowly heal while they fight.'},
 {id:'kobold',zone:'caves',name:'Kobold mine',mob:'Kobold',lv:[18,20],hp:980,dmg:50,spd:1.9,pack:[2,3],xp:560,drops:[['lantern',.4],['pick',.3],['gems',.14]],gear:.13,elite:{name:'Foreman Grix',item:'helm'},need:60,gang:.12,text:'Each extra kobold makes the others hit harder.'},
 {id:'slime',zone:'fen',name:'Bubbling bog',mob:'Bog slime',lv:[20,22],hp:1650,dmg:60,spd:2.1,pack:[1,2],xp:760,drops:[['jelly',.5],['slimecore',.3],['bogpearl',.13]],gear:.16,elite:{name:'Old Gloop',item:'gloopcrown'},need:60,split:1,text:'Splits into two little slimes when beaten.'},
 {id:'toad',zone:'fen',name:'Lily pools',mob:'Giant toad',lv:[22,25],hp:2750,dmg:84,spd:2.3,pack:[1,2],xp:1450,drops:[['toadleg',.5],['toadskin',.32],['toadstone',.14]],gear:.17,elite:{name:'Grandpa Croak',item:'croakgem'},need:60,gulp:1,text:'Swallows your pet for a moment, or pins you if you are alone.'},
 {id:'wisp',zone:'fen',name:'Lantern marsh',mob:'Will-o\'-wisp',tag:'Wisp',lv:[25,27],hp:1600,dmg:50,spd:1.8,pack:[2,3],xp:1150,drops:[['wispdust',.45],['coldflame',.3],['bottled',.12]],gear:.13,elite:{name:'The drowned lantern',item:'drownedlight'},need:60,sap:10,text:'Every touch drains your {res}.'},
 {id:'troll',zone:'fen',name:'Rootbridge',mob:'Swamp troll',lv:[28,30],hp:7400,dmg:128,spd:2.2,pack:[1,1],xp:4900,drops:[['trollhide',.5],['trolltusk',.36],['mossheart',.18]],gear:.26,elite:{name:'The Mudmother',item:'mudcrown'},need:70,slam:3,text:'Winds up a crushing slam. A stun stops the blow.'},
 {id:'skeleton',zone:'grave',name:'Rusted gate',mob:'Skeleton',lv:[30,32],hp:2450,dmg:88,spd:1.9,pack:[2,3],xp:2150,drops:[['bone',.5],['rustblade',.3],['oldcoin',.12]],gear:.13,elite:{name:'Captain Rattles',item:'captainskull'},need:40,rise:.4,text:'Some of them get back up.'},
 {id:'ghoul',zone:'grave',name:'Open graves',mob:'Ghoul',lv:[32,35],hp:4700,dmg:98,spd:2.1,pack:[1,2],xp:4300,drops:[['ghoulclaw',.5],['shroud',.32],['locket',.14]],gear:.17,elite:{name:'The gravedigger',item:'gravespade'},need:70,ramp:.06,text:'Attacks faster the longer the fight goes on.'},
 {id:'ghost',zone:'grave',name:'Ruined chapel',mob:'Ghost',lv:[35,37],hp:4400,dmg:140,spd:2,pack:[1,2],xp:5000,drops:[['ectoplasm',.5],['gravecandle',.32],['veil',.14]],gear:.17,elite:{name:'The pale bride',item:'palering'},need:60,fade:1,text:'Fades out now and then. Only poison and rot still hurt it fully.'},
 {id:'knight',zone:'grave',name:'The crypt',mob:'Bone knight',lv:[38,40],hp:12000,dmg:182,spd:2.4,pack:[1,1],xp:14500,drops:[['boneplate',.5],['blackspur',.36],['cryptkey',.18]],gear:.28,elite:{name:'Lord Marrow',item:'marrowcrown'},need:60,guard:.14,text:'Raises a bone shield again and again. Poison and rot seep through it.'},
 {id:'frostwolf',zone:'pass',name:'Frostpine trail',mob:'Frost wolf',many:'frost wolves',lv:[40,42],hp:5400,dmg:104,spd:2,pack:[2,3],xp:5400,drops:[['frostfur',.5],['icefang',.3],['snowgem',.12]],gear:.13,elite:{name:'The night wolf',item:'alphafang'},need:40,rush:.15,text:'Each wolf attacks faster while its packmates live.'},
 {id:'harpy',zone:'pass',name:'Harpy cliffs',mob:'Harpy',many:'harpies',lv:[42,45],hp:8800,dmg:146,spd:2.1,pack:[1,2],xp:9800,drops:[['quill',.5],['talon',.32],['stormegg',.14]],gear:.17,elite:{name:'The crimson queen',item:'stormcrown'},need:70,soar:1,text:'Takes to the air, where swords and fists barely reach. A stun brings it down.'},
 {id:'wraith',zone:'pass',name:'Glacier cave',mob:'Ice wraith',lv:[45,47],hp:10000,dmg:150,spd:2,pack:[1,2],xp:12200,drops:[['rime',.5],['icecloak',.32],['frozentear',.14]],gear:.17,elite:{name:'The hollow king',item:'hollowcrown'},need:60,chill:.07,text:'Every touch chills you and slows your attacks. Kill it before you freeze.'},
 {id:'yeti',zone:'pass',name:'Yeti summit',mob:'Yeti',many:'yetis',lv:[48,50],hp:23000,dmg:212,spd:2.4,pack:[1,1],xp:32000,drops:[['yetifur',.5],['yetihorn',.36],['heartice',.18]],gear:.28,elite:{name:'Old Grudge',item:'grandhorn'},need:50,slam:2.4,knock:1.6,text:'Hurls a boulder that knocks you flat. Stun it, dodge it, or hide behind a shield.'},
 {id:'scorpion',zone:'sands',name:'Sunken columns',mob:'Scorpion',lv:[50,52],hp:9800,dmg:98,spd:2,pack:[2,3],xp:9800,drops:[['stinger',.5],['chitin',.3],['amber',.12]],gear:.13,elite:{name:'Queen Barb',item:'queenbarb'},need:40,sting:.055,text:'Every sting makes the poison worse, up to five times.'},
 {id:'mummy',zone:'sands',name:'Painted tomb',mob:'Mummy',many:'mummies',lv:[52,55],hp:16500,dmg:158,spd:2.2,pack:[1,2],xp:18500,drops:[['linen',.5],['scarab',.32],['ankh',.14]],gear:.17,elite:{name:'Pharaoh Senket',item:'deathmask'},need:70,wither:6,text:'Its touch is a curse. All healing works half as well while it lasts.'},
 {id:'sandworm',zone:'sands',name:'Worm canyon',mob:'Sand worm',lv:[55,57],hp:19500,dmg:164,spd:2.2,pack:[1,2],xp:23500,drops:[['wormtooth',.5],['wormhide',.32],['sandpearl',.14]],gear:.17,elite:{name:'The old maw',item:'oldmaw'},need:60,burrow:1.8,text:'Dives under the sand, where nothing can touch it, then bursts up beneath you.'},
 {id:'djinn',zone:'sands',name:'Moonlit palace',mob:'Djinn',many:'djinn',lv:[58,60],hp:40000,dmg:208,spd:2.3,pack:[1,1],xp:62000,drops:[['smoke2',.5],['bracer',.36],['wish',.18]],gear:.28,elite:{name:'The lamp lord',item:'lamplord'},need:50,mirage:1,text:'Splits into three as it weakens. Two are only smoke. Strike the real one.'},
 {id:'sporecap',zone:'gloam',name:'Glowcap grove',mob:'Spore cap',lv:[60,62],hp:15500,dmg:108,spd:2,pack:[2,3],xp:15500,drops:[['spores',.5],['capslice',.3],['glowgill',.12]],gear:.13,elite:{name:'Old Puffer',item:'puffcrown'},need:40,spore:1.1,text:'Bursts when it dies. Shields and quick potions help.'},
 {id:'dryad',zone:'gloam',name:'Hidden glade',mob:'Dryad',lv:[62,65],hp:20500,dmg:100,spd:2.1,pack:[2,2],xp:21000,drops:[['heartwood',.5],['sapamber',.32],['blossom',.14]],gear:.17,elite:{name:'The thorn mother',item:'thornheart'},need:70,tend:.07,text:'Heals whichever dryad is hurt the most. A stun stops the song.'},
 {id:'stag',zone:'gloam',name:'Moonbeam wood',mob:'Shadow stag',lv:[65,67],hp:33000,dmg:134,spd:2.1,pack:[1,2],xp:38000,drops:[['shadowhide',.5],['antler',.32],['moontear',.14]],gear:.17,elite:{name:'Nightcrown',item:'nightantler'},need:60,gore:2.3,text:'Every third attack is a charge that always hits hard. A stun breaks its run.'},
 {id:'rotwood',zone:'gloam',name:'Dead hollow',mob:'Rotwood giant',lv:[68,70],hp:58000,dmg:222,spd:2.4,pack:[1,1],xp:92000,drops:[['rotbark',.5],['shelfcap',.36],['oldroot',.18]],gear:.28,elite:{name:'Grandfather Rot',item:'rotcrown'},need:50,bark:.07,text:'Its bark thickens as you fight. Fire, poison and critical hits strip it away.'},
 {id:'fireimp',zone:'peak',name:'Ash slope',mob:'Fire imp',lv:[70,72],hp:25500,dmg:124,spd:1.9,pack:[2,3],xp:25000,drops:[['impash',.5],['impwing',.3],['emberjar',.12]],gear:.13,elite:{name:'Smolder',item:'bluefire'},need:40,swipe:.1,text:'Snatches your healing potions. Beat it to get them back.'},
 {id:'magmahound',zone:'peak',name:'Lava river',mob:'Magma hound',lv:[72,75],hp:46000,dmg:146,spd:2.1,pack:[1,2],xp:49000,drops:[['magmaclaw',.5],['slag',.32],['firecore',.14]],gear:.17,elite:{name:'Furnace',item:'furnaceheart'},need:70,scorch:.12,text:'Sets the ground under you on fire for a few seconds.'},
 {id:'golem',zone:'peak',name:'Obsidian cavern',mob:'Obsidian golem',lv:[75,77],hp:58000,dmg:142,spd:2.3,pack:[1,2],xp:66000,drops:[['obsidian',.5],['golemfist',.32],['darkgem',.14]],gear:.17,elite:{name:'The black mirror',item:'blackmirror'},need:60,thorns:.009,text:'Turns part of every blow back on you. Pets, poison and rot are safe to use.'},
 {id:'dragon',zone:'peak',name:'Ember crater',mob:'Ember drake',lv:[78,80],hp:112000,dmg:212,spd:2.3,pack:[1,1],xp:180000,drops:[['dragonscale',.5],['dragonhorn',.36],['dragonegg',.18]],gear:.3,elite:{name:'The Ember Dragon',item:'emberheart'},need:50,dragon:1,soar:1,scorch:.12,slam:2.5,text:'Fights in three stages: claws, then wings and burning ground, then fire. Stun it before the last breath lands.'},
 {id:'crab',zone:'city',name:'Coral gate',mob:'Reef crab',lv:[80,82],hp:41000,dmg:140,spd:2,pack:[2,3],xp:41000,drops:[['coralshard',.5],['crabclaw',.3],['bluepearl',.12]],gear:.13,elite:{name:'The living reef',item:'coralcrown'},need:40,shell:3,text:'Pulls into its shell, where little gets through. A stun cracks it open.'},
 {id:'siren',zone:'city',name:'Sunken theater',mob:'Siren',lv:[82,85],hp:72000,dmg:164,spd:2.1,pack:[1,2],xp:80000,drops:[['sirenscale',.5],['harpstring',.32],['songshell',.14]],gear:.17,elite:{name:'Lady Undertow',item:'sirenharp'},need:70,sing:2.2,text:'Her song leaves you standing there, dreaming. Stun her before the last note.'},
 {id:'angler',zone:'city',name:'The deep trench',mob:'Deep angler',lv:[85,87],hp:80000,dmg:162,spd:2.1,pack:[1,2],xp:108000,drops:[['lurelight',.5],['anglertooth',.32],['blackpearl',.14]],gear:.17,elite:{name:'The last light',item:'deeplantern'},need:60,fade:1,ambush:2.4,text:'Vanishes into the dark, then bites far harder. Poison and rot still find it.'},
 {id:'kraken',zone:'city',name:'Throne of the deep',mob:'Kraken',many:'krakens',lv:[88,90],hp:158000,dmg:240,spd:2.4,pack:[1,1],xp:290000,drops:[['inksac',.5],['sucker',.36],['sunkengold',.18]],gear:.28,elite:{name:'The drowned king',item:'krakencrown'},need:50,gulp:1,ink:5,text:'Grabs whoever stands closest, and its ink makes you miss.'},
 {id:'sprite',zone:'sky',name:'Falling isles',mob:'Storm sprite',lv:[90,92],hp:66000,dmg:160,spd:1.9,pack:[2,3],xp:66000,drops:[['cloudpuff',.5],['sparkcore',.3],['raindrop',.12]],gear:.13,elite:{name:'Thunderhead',item:'thunderheart'},need:40,avenge:.35,text:'When one bursts, the others drink its lightning and hit harder.'},
 {id:'griffin',zone:'sky',name:'Golden nests',mob:'Griffin',lv:[92,95],hp:100000,dmg:172,spd:2.1,pack:[1,2],xp:130000,drops:[['griffinfeather',.5],['griffintalon',.32],['skyegg',.14]],gear:.17,elite:{name:'The Windmother',item:'griffincrest'},need:70,soar:1,gore:2,text:'Fights from the air, and every third attack is a dive that hits hard. A stun brings it down.'},
 {id:'starknight',zone:'sky',name:'Court of stars',mob:'Star knight',lv:[95,97],hp:120000,dmg:186,spd:2.1,pack:[1,2],xp:175000,drops:[['starplate',.5],['starsteel',.32],['moonlace',.14]],gear:.17,elite:{name:'The first star',item:'starblade'},need:60,guard:.1,ramp:.05,text:'Raises a shield of starlight, and fights faster the longer it stands.'},
 {id:'phoenix',zone:'sky',name:'Temple of dawn',mob:'Phoenix',many:'phoenixes',lv:[98,100],hp:170000,dmg:275,spd:2.3,pack:[1,1],xp:480000,drops:[['phoenixash',.5],['phoenixplume',.36],['sunstone',.18]],gear:.3,elite:{name:'The Dawnbringer',item:'phoenixheart'},need:50,reborn:.45,scorch:.12,text:'Burns the ground, and rises once more from its own ashes in a burst of fire.'},
 {id:'mimic',late:1,zone:'fair',name:'Prize booths',mob:'Mimic',lv:[100,102],hp:135000,dmg:224,spd:2.2,pack:[1,2],xp:300000,drops:[['prizeticket',.5],['mimictooth',.32],['jackpot',.14]],gear:.17,elite:{name:'The grand prize',item:'grandprize'},need:60,feign:1,ambush:2.4,hoard:1,text:'Looks like a prize until it bites, and the first bite is a big one. It spills extra gold.'},
 {id:'puppet',late:1,zone:'fair',name:'Puppet theater',mob:'Marionette',lv:[102,105],hp:155000,dmg:237,spd:2.1,pack:[1,2],xp:355000,drops:[['puppetstring',.5],['porcelain',.32],['velvet',.14]],gear:.17,elite:{name:'Madame Splinter',item:'primamask'},need:60,tangle:6,text:'Ties up one of your abilities with her strings for 6 seconds.'},
 {id:'juggler',late:1,zone:'fair',name:'Ring of fire',mob:'Fire juggler',lv:[105,107],hp:105000,dmg:188,spd:2.1,pack:[2,3],xp:245000,drops:[['torchstub',.5],['jesterbell',.3],['firepowder',.12]],gear:.14,elite:{name:'Old Cinderhands',item:'cinderhat'},need:70,juggle:.55,text:'Every third attack, he throws all three torches at once.'},
 {id:'ringmaster',late:1,zone:'fair',name:'The big top',mob:'Ringmaster',lv:[108,110],hp:330000,dmg:370,spd:2.4,pack:[1,1],xp:900000,drops:[['whipend',.5],['goldbutton',.36],['moonlantern',.18]],gear:.3,elite:{name:'Mister Midnight',item:'midnighthat'},need:50,call:11,text:'Cracks his whip, and another puppet joins the show.'},
 {id:'tinsoldier',late:1,zone:'gears',name:'Brass gate',mob:'Tin soldier',lv:[110,112],hp:142000,dmg:199,spd:2,pack:[2,3],xp:310000,drops:[['tincog',.5],['windkey',.3],['springcoil',.12]],gear:.14,elite:{name:'The brass colonel',item:'tinmedal'},need:50,wound:1,text:'Fights like mad until its spring runs down. Then it winds itself up again.'},
 {id:'brassspider',late:1,zone:'gears',name:'Mending hall',mob:'Brass spider',lv:[112,115],hp:215000,dmg:267,spd:2.1,pack:[1,2],xp:600000,drops:[['spiderleg2',.5],['greenglass',.32],['finetools',.14]],gear:.17,elite:{name:'Mother Mainspring',item:'brassheart'},need:70,tend:.045,text:'Repairs whatever is hurt, itself included. A stun makes it drop its tools.'},
 {id:'steambull',late:1,zone:'gears',name:'Boiler yard',mob:'Steam bull',lv:[115,117],hp:250000,dmg:274,spd:2.3,pack:[1,2],xp:600000,drops:[['valve',.5],['coalheart',.32],['bullhorn',.14]],gear:.17,elite:{name:'Old Pressure',item:'pressurecrown'},need:60,slam:2.3,text:'Builds up steam and lets it out all at once. A stun opens the valve.'},
 {id:'clockwarden',late:1,zone:'gears',name:'The great clock',mob:'Clock warden',lv:[118,120],hp:400000,dmg:431,spd:2.5,pack:[1,1],xp:1550000,drops:[['clockhand',.5],['goldgear',.36],['hourglass',.18]],gear:.3,elite:{name:'The thirteenth hour',item:'wardencrown'},need:50,rewind:.3,text:'When it is nearly beaten, it turns back time. Your abilities have to wait a little longer, too.'},
 {id:'voidling',late:1,zone:'edge',name:'Broken shore',mob:'Voidling',lv:[120,122],hp:140000,dmg:177,spd:1.9,pack:[3,4],xp:390000,drops:[['voidwisp',.45],['nighthorn',.27],['emptystone',.11]],gear:.11,elite:{name:'The hungry dark',item:'voidheart'},need:50,sap:5,text:'They come in crowds, and every touch drains you a little.'},
 {id:'stareater',late:1,zone:'edge',name:'Shore of no stars',mob:'Star eater',lv:[122,125],hp:275000,dmg:300,spd:2.2,pack:[1,2],xp:880000,drops:[['staroil',.5],['mantascale',.32],['swallowedstar',.14]],gear:.17,elite:{name:'The swallower of light',item:'starmaw'},need:80,feast:.22,text:'Drinks part of every bit of healing you get.'},
 {id:'echo',late:1,zone:'edge',name:'Hall of mirrors',mob:'Mirror knight',lv:[125,127],hp:300000,dmg:293,spd:2.2,pack:[1,2],xp:1000000,drops:[['mirrorshard',.5],['blankface',.32],['silverdust',.14]],gear:.17,elite:{name:'Your reflection',item:'echoblade'},need:60,mirror:.3,text:'Answers some of your abilities with a blow of its own.'},
 {id:'unmaker',late:1,zone:'edge',name:'The last place',mob:'Unmaker',lv:[128,130],hp:560000,dmg:493,spd:2.5,pack:[1,1],xp:2200000,drops:[['voidscale',.5],['whitehorn',.36],['blacksun',.18]],gear:.34,elite:{name:'The End',item:'lasthalo'},need:50,unmake:11,ramp:.03,text:'Every so often it unmakes your shields, songs and boosts. A stun makes it lose its place.'}
];
const RAR=[{name:'Common',m:1,col:'#d9c6c4'},{name:'Fine',m:1.28,col:'#7fd6b4'},{name:'Rare',m:1.62,col:'#8dbcff'},{name:'Heroic',m:2.05,col:'#ffb765'}];
const SLOTS={weapon:'Weapon',head:'Headgear',chest:'Body armor',boots:'Boots',charm:'Charm'};
const NOUN={
 warrior:{weapon:['Notched sword','Iron sword','Steel broadsword','Tempered greatsword','Dripstone blade','Fensteel blade','Gravebound blade','Frostforged blade','Sunforged blade','Gloamwood blade','Dragonfire greatsword','Tidecleaver','Starforged blade','Ringmaster\'s sabre','Mainspring blade','First light sword'],head:['Dented helm','Iron helm','Visored helm','Crested helm','Dripstone helm','Fensteel helm','Gravebound helm','Frostforged helm','Sunforged helm','Antlered helm','Obsidian helm','Coral helm','Griffin helm','Harlequin helm','Brasswork helm','First light helm'],chest:['Patched mail','Iron breastplate','Steel breastplate','Tempered plate','Dripstone plate','Fensteel plate','Gravebound plate','Frostforged plate','Sunforged plate','Barkplate','Dragonscale plate','Pearlshell plate','Starforged plate','Big top plate','Brasswork plate','First light plate']},
 archer:{weapon:['Ash bow','Yew bow','Horn bow','Silkstring bow','Fangwood bow','Mirewood bow','Bonewood bow','Icehorn bow','Scorpiontail bow','Dryad bow','Dragonbone bow','Kelpstring bow','Griffinwing bow','Carousel bow','Clockspring bow','First light bow'],head:['Felt cap','Hunter\'s cap','Ranger\'s cap','Silk-lined cap','Shadow cap','Mire cap','Mourner\'s cap','Wolfhide cap','Desert cowl','Mosswood cowl','Emberfeather cowl','Finned cowl','Skyfeather cowl','Lantern cowl','Copper cowl','First light cowl'],chest:['Hide vest','Leather jerkin','Studded jerkin','Batskin jerkin','Lizardhide jerkin','Toadskin jerkin','Shroud jerkin','Wolfhide jerkin','Chitin jerkin','Leafweave jerkin','Dragonhide jerkin','Sirenscale jerkin','Cloudhide jerkin','Midnight jerkin','Riveted jerkin','First light jerkin']},
 mage:{weapon:['Crooked staff','Oak staff','Runed staff','Crystal staff','Ember staff','Wisplight staff','Ghostwood staff','Glacier staff','Djinnfire staff','Heartwood staff','Staff of the caldera','Tidecaller staff','Staff of the high sun','Moonlantern staff','Pendulum staff','First light staff'],head:['Limp hat','Pointed hat','Starred hat','Silk hat','Ember hat','Wisplight hat','Ghostly hat','Snowdrift hat','Starlit hat','Glowcap hat','Cinder hat','Pearl-trimmed hat','Constellation hat','Conjurer\'s hat','Cogwheel hat','First light hat'],chest:['Plain robe','Woven robe','Runed robe','Silk robe','Ember robe','Wisplight robe','Ghostly robe','Snowdrift robe','Starlit robe','Glowcap robe','Cinder robe','Deepwater robe','Constellation robe','Conjurer\'s robe','Emerald glass robe','First light robe']},
 warlock:{weapon:['Stained book','Bound grimoire','Whispering tome','Webbed codex','Black codex','Drowned codex','Codex of the dead','Rimebound codex','Codex of sands','Codex of spores','Codex of ash','Codex of the deep','Codex of falling stars','Codex of bad fortunes','Codex of lost hours','Codex of first light'],head:['Moth-eaten hood','Black hood','Horned hood','Silk hood','Nightwing hood','Mire hood','Gravecaller\'s hood','Harpyfeather hood','Jackal hood','Rotwood hood','Dragonskull hood','Anglerlight hood','Eclipse hood','Fortune teller\'s hood','Coalsmoke hood','First light hood'],chest:['Ragged vestment','Dusk vestment','Bone vestment','Webbed vestment','Nightwing vestment','Mire vestment','Gravecaller\'s vestment','Harpyfeather vestment','Mummycloth vestment','Rotwood vestment','Ashen vestment','Krakenskin vestment','Eclipse vestment','Fortune teller\'s vestment','Coalsmoke vestment','First light vestment']},
 thief:{weapon:['Chipped daggers','Iron daggers','Steel daggers','Fang daggers','Gemmed daggers','Mire daggers','Bone daggers','Icicle daggers','Stinger daggers','Thorn daggers','Obsidian daggers','Krakenbeak daggers','Lightning daggers','Knife-thrower\'s daggers','Clockhand daggers','First light daggers'],head:['Frayed mask','Cloth mask','Leather mask','Silk mask','Shadow mask','Toadskin mask','Skull mask','Wolfhide mask','Desert veil','Moonlit mask','Smoke mask','Inkblack mask','Cloud mask','Masquerade mask','Brass mask','First light mask'],chest:['Patched vest','Leather vest','Padded vest','Batskin vest','Lizardhide vest','Toadskin vest','Shroud vest','Wolfhide vest','Chitin vest','Shadowhide vest','Dragonhide vest','Eelskin vest','Stormsilk vest','Tumbler\'s vest','Lockbreaker\'s vest','First light vest']},
 hunter:{weapon:['Old crossbow','Oak crossbow','Steel crossbow','Silkstring crossbow','Dripstone crossbow','Mirewood crossbow','Bonewood crossbow','Icehorn crossbow','Scorpiontail crossbow','Thornwood crossbow','Dragonbone crossbow','Anchorchain crossbow','Thunder crossbow','Firework crossbow','Steam crossbow','First light crossbow'],head:['Floppy hat','Felt hat','Trapper\'s hat','Batskin hat','Lizardhide hat','Toadskin hat','Mourner\'s hat','Wolfhide hat','Dune hat','Stag-horn hat','Emberfeather hat','Tidefarer\'s hat','Griffinplume hat','Beast tamer\'s hat','Goggled hat','First light hat'],chest:['Worn coat','Wool coat','Trapper\'s coat','Silk-lined coat','Lizardhide coat','Trollhide coat','Mourner\'s coat','Yetifur coat','Wormhide coat','Shadowhide coat','Dragonhide coat','Sharkhide coat','Griffinhide coat','Beast tamer\'s coat','Boilerhide coat','First light coat']},
 cleric:{weapon:['Tarnished mace','Iron mace','Sunburst mace','Silver mace','Dripstone mace','Fensteel mace','Mace of last rites','Northlight mace','Sunfire mace','Moonbeam mace','Mace of the first flame','Pearl mace','Mace of the high sun','Lantern mace','Bell tower mace','First light mace'],head:['Plain circlet','Copper circlet','Sunburst circlet','Silver circlet','Crystal circlet','Mirelight circlet','Mourner\'s circlet','Northlight circlet','Sunfire circlet','Moonbeam circlet','Emberlight circlet','Pearl circlet','Phoenix circlet','Moonlit circlet','Golden gear circlet','First light circlet'],chest:['Plain vestment','Linen vestment','Sunburst vestment','Silk vestment','Crystal vestment','Mirelight vestment','Mourner\'s vestment','Northlight vestment','Sunfire vestment','Moonbeam vestment','Emberlight vestment','Tidelight vestment','Phoenix vestment','Moonlit vestment','Chimeglass vestment','First light vestment']},
 bard:{weapon:['Cracked lute','Oak lute','Maple lute','Silkstring lute','Dripstone lute','Mirewood lute','Bonewood lute','Icehorn lute','Palace lute','Dryad lute','Dragonsong lute','Siren\'s lute','Skysong lute','Carnival lute','Music box lute','First light lute'],head:['Flat hat','Plumed hat','Velvet hat','Silk hat','Gemmed hat','Toadskin hat','Funeral hat','Stormfeather hat','Turbaned hat','Mushroom cap','Emberfeather hat','Seashell hat','Skyfeather hat','Showman\'s hat','Chiming hat','First light hat'],chest:['Patched doublet','Wool doublet','Velvet doublet','Silk doublet','Lizardhide doublet','Toadskin doublet','Funeral doublet','Yetifur doublet','Palace doublet','Leafweave doublet','Dragonsilk doublet','Pearl-button doublet','Starsilk doublet','Showman\'s doublet','Music box doublet','First light doublet']},
 monk:{weapon:['Frayed wraps','Linen wraps','Studded wraps','Batskin wraps','Gemstone knuckles','Trollhide wraps','Bone knuckles','Glacier knuckles','Sunstone knuckles','Ironbark knuckles','Dragonclaw knuckles','Crabshell knuckles','Skybreaker knuckles','Strongman knuckles','Piston knuckles','First light knuckles'],head:['Frayed headband','Cotton headband','Studded headband','Silk headband','Gemmed headband','Toadskin headband','Mourner\'s headband','Wolfhide headband','Desert headband','Vine headband','Emberlight headband','Tidal headband','Zephyr headband','Acrobat\'s headband','Copper headband','First light headband'],chest:['Worn gi','Cotton gi','Padded gi','Silk gi','Lizardhide gi','Toadskin gi','Shroud gi','Snowdrift gi','Palace gi','Leafweave gi','Dragonsilk gi','Wavecrest gi','Zephyr gi','Acrobat\'s gi','Emerald gi','First light gi']},
 any:{boots:['Worn boots','Sturdy boots','Trail boots','Batskin boots','Lizardhide boots','Toadskin boots','Gravewalker boots','Snowstep boots','Dunestrider boots','Mossfoot boots','Cinderwalker boots','Tidewalker boots','Cloudstep boots','Stiltwalker boots','Clockwork boots','First light boots'],charm:['Bent charm','Copper charm','Jade charm','Glowcap charm','Gemstone charm','Toadstone charm','Locket charm','Heart-ice charm','Scarab charm','Amber leaf charm','Dragon-eye charm','Black pearl charm','Phoenix charm','Golden ticket charm','Mainspring charm','First light charm']}};
const SUFFIX=[['of the fox','crit',1],['of the ox','hp',4.5],['of the wasp','haste',.8],['of the badger','armor',2.2],['of the owl','regen',1.2]];
const POTIONS={potion:{name:'Healing potion',cost:12,text:'Drunk on its own when you fall below 35% health. Heals 45%.'},might:{name:'Elixir of might',cost:60,text:'20% more damage for 10 minutes of hunting.'},wisdom:{name:'Elixir of wisdom',cost:60,text:'25% more experience for 10 minutes of hunting.'},clarity:{name:'Elixir of clarity',cost:60,text:'You gain {res} 40% faster for 10 minutes of hunting.'}};
// saves made before a race was renamed keep working
const OLD_RACE={['hob'+'bit']:'halfling'},renamed=g=>{if(g&&OLD_RACE[g.race])g.race=OLD_RACE[g.race];return g};
// 0 is an empty slot, 1 to 16 are the gear tiers that names and looks follow
const tierOf=l=>l<4?1:l<7?2:l<11?3:l<16?4:l<21?5:l<31?6:l<41?7:l<51?8:l<61?9:l<71?10:l<81?11:l<91?12:l<101?13:l<111?14:l<121?15:16;
// Gear sets: pieces from bosses, the tower and daily quests. Two or four worn together add the bonuses in m.
const SETS={
 ember:{name:'Emberheart',col:'#ff9a5a',two:{dmg:.08},four:{dmg:.06,critdmg:.25},t2:'8% more damage',t4:'6% more damage and 25% stronger critical hits'},
 stone:{name:'Stonewarden',col:'#c8b89a',two:{hp:.1},four:{hp:.1,armor:.2},t2:'10% more health',t4:'10% more health and 20% more armor'},
 storm:{name:'Stormcaller',col:'#8dbcff',two:{haste:.08},four:{haste:.06,crit:.08},t2:'8% faster attacks',t4:'6% faster attacks and 8% more critical hits'},
 moon:{name:'Moonwell',col:'#c0a8ff',two:{regen:.12},four:{heal:.2,leech:.03},t2:'12% more {res}',t4:'20% stronger healing, and 3% of your damage heals you'},
 luck:{name:'Lucky clover',col:'#7fd6b4',two:{loot:.15},four:{sell:.15,xp:.1},t2:'15% more loot',t4:'15% better prices and 10% more experience'}};
// ---------- crafting: every monster's parts make one kind of gear, and every region belongs to a gear set ----------
const CRAFT={fields:['luck','charm'],caves:['stone','head'],fen:['moon','charm'],grave:['ember','head'],pass:['storm','charm'],sands:['luck','head'],gloam:['moon','head'],peak:['ember','charm'],city:['stone','charm'],sky:['storm','head'],fair:['moon','charm'],gears:['stone','head'],edge:['ember','charm']};
// Village upgrades are shared by every hero.
const VILLAGE={
 inn:{name:'Inn',max:8,text:n=>`Heroes hunt for up to ${8+n} hours while you are away`,icon:'town'},
 yard:{name:'Training yard',max:10,mod:'dmg',per:.02,text:n=>`${n*2}% more damage`,icon:'skills'},
 garden:{name:'Healing garden',max:10,mod:'hp',per:.02,text:n=>`${n*2}% more health`,icon:'heal'},
 market:{name:'Market',max:10,mod:'sell',per:.04,text:n=>`${n*4}% better prices when you sell`,icon:'coins'},
 library:{name:'Library',max:10,mod:'xp',per:.03,text:n=>`${n*3}% more experience`,icon:'mind'},
 shrine:{name:'Lucky shrine',max:10,mod:'loot',per:.03,text:n=>`${n*3}% more loot`,icon:'charm'}};
const VILLAGE_COST=[400,2000,10000,50000,200000,800000,3e6,1e7,3e7,1e8];
// Three guardians found only in the endless tower, one every ten floors.
const GUARDIANS=[
 {id:'gatekeeper',tower:1,name:'Lower halls',mob:'The Gatekeeper',many:'Gatekeepers',lv:[80,80],spd:2.4,slam:2.2,guard:.08,drops:[],elite:{name:'The Gatekeeper'},text:'Raises a stone shield and winds up a crushing blow. A stun stops the blow.'},
 {id:'prism',tower:1,name:'Crystal floors',mob:'The Prism Warden',many:'Prism Wardens',lv:[80,80],spd:2.1,mirage:1,chill:.05,drops:[],elite:{name:'The Prism Warden'},text:'Splits into three as it weakens. Two are only light. Its touch chills you.'},
 {id:'tyrant',tower:1,name:'Open summit',mob:'The Storm Tyrant',many:'Storm Tyrants',lv:[80,80],spd:2.2,slam:2,knock:1.2,enrage:1,drops:[],elite:{name:'The Storm Tyrant'},text:'His hammer knocks you flat, and he attacks faster when badly hurt.'}];
// ---------- weekly giants: one at a time, a new one every Monday ----------
const GIANT_LVL=20,GIANTS=[
 {id:'titan',name:'Green valley',mob:'The Sleeping Titan',spd:2.6,slam:2,regrow:.0006,text:'Slow, enormous and always healing. A stun stops his crushing blow.'},
 {id:'hydra',name:'Frozen lake',mob:'The Three-Headed Frost',spd:1.7,chill:.05,text:'Three heads, three bites. The cold slows your attacks.'},
 {id:'colossus',name:'Old foundry',mob:'The Clockwork Colossus',spd:2.4,guard:.05,enrage:1,text:'Shields itself with steam, and runs hot when badly damaged.'},
 {id:'moth',name:'Moonlit glade',mob:'The Moth Queen',spd:2,soar:1,sap:6,text:'Takes to the air, and her dust drains your {res}.'},
 {id:'leviathan',name:'Wreckers\' beach',mob:'The Bone Leviathan',spd:2.2,fade:1,wither:5,undead:1,text:'Fades into ghost fire, and its curse halves your healing.'},
 {id:'scarecrow',name:'Harvest field',mob:'The Harvest King',spd:2.2,ramp:.012,scorch:.06,text:'Attacks faster and faster, and sets the wheat on fire.'}].map(g=>({...g,giant:1,many:g.mob,lv:[80,80],pack:[1,1],drops:[],gear:0,elite:{name:g.mob}}));
// ---------- pets: hatched from eggs, shared by every hero, one at a hero's side. Copies make the bonus grow. ----------
const EGGS=[{name:'Speckled egg',warm:150},{name:'Leaf egg',warm:300},{name:'Silver egg',warm:600},{name:'Golden egg',warm:1000}],PET_MAX=5;
const PETS={
 fox:{name:'Fox cub',egg:0,mods:{loot:.06},text:x=>`${x(.06)} more loot`},chick:{name:'Brave chick',egg:0,mods:{xp:.05},text:x=>`${x(.05)} more experience`},frog:{name:'Frog prince',egg:0,mods:{sell:.08},text:x=>`${x(.08)} better prices when you sell`},hedgehog:{name:'Hedgehog',egg:0,mods:{armor:.08},text:x=>`${x(.08)} more armor`},
 owl:{name:'Owlet',egg:1,mods:{xp:.08},text:x=>`${x(.08)} more experience`},cat:{name:'Kitten',egg:1,mods:{dodge:.03},text:x=>`${x(.03)} chance to dodge`},penguin:{name:'Penguin',egg:1,mods:{regen:.1},text:x=>`${x(.1)} more {res}`},mushling:{name:'Mushling',egg:1,mods:{hp:.06},text:x=>`${x(.06)} more health`},
 pebble:{name:'Pebble',egg:2,mods:{guard:.05},text:x=>`Take ${x(.05)} less damage`},ghostling:{name:'Ghostling',egg:2,mods:{crit:.04},text:x=>`${x(.04)} more critical chance`},
 dragonet:{name:'Dragonet',egg:3,mods:{dmg:.07},text:x=>`${x(.07)} more damage`},starling:{name:'Star spirit',egg:3,mods:{dmg:.03,xp:.06,loot:.06},text:x=>`${x(.03)} more damage, ${x(.06)} more experience and ${x(.06)} more loot`}};
const petMul=n=>1+.25*(Math.min(PET_MAX,Math.max(1,n))-1);
// ---------- rebirth: at level 100, with the Dawnbringer beaten, a hero walks through the Moss Gate and starts a new life as anybody ----------
const REBORN_POINTS=3,BLESS_MAX=5,BLESS={
 might:{name:'Might',text:n=>`${n*6}% more damage`,mods:{dmg:.06}},stone:{name:'Endurance',text:n=>`${n*6}% more health and ${n*4}% more armor`,mods:{hp:.06,armor:.04}},wisdom:{name:'Wisdom',text:n=>`${n*20}% more experience`,mods:{xp:.2}},
 fortune:{name:'Fortune',text:n=>`${n*8}% more loot and ${n*8}% better prices`,mods:{loot:.08,sell:.08}},swift:{name:'Swiftness',text:n=>`${n*3}% faster attacks and ${n}% chance to dodge`,mods:{haste:.03,dodge:.01}},flow:{name:'Spirit',text:n=>`${n*8}% more {res}, and you rest ${n*10}% faster`,mods:{regen:.08,rest:.1}},
 memory:{name:'Memory',text:n=>`Every new life starts at level ${1+n*5}`,mods:{}},heir:{name:'Inheritance',text:n=>`Your old gear comes back at level ${80-n*10}`,mods:{}}};
const TALES=typeof STORIES!=='undefined'?STORIES:require('./story.js'),TALE_LVL=4;
const TOWER_OPEN=30,TOWER_PACKS=3,STAR_MAX=10,MASTER=200;
const ELITE_ODDS=.03,BAG_START=12,BAG_MAX=32,OFFLINE_CAP=8*3600,GEAR_TOP=130;

// What each achievement counts, how much is needed and what it pays. V is the village, shared by every hero.
const sumOf=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
const ACHIEVEMENTS=[
 {id:'r1',name:'Through the gate',text:'Be born again',n:1,get:V=>V.born,gold:1e6},{id:'r3',name:'Old soul',text:'Be born again 3 times with one hero',n:3,get:V=>V.born,gold:5e6},{id:'t1',name:'A good listener',text:'Finish a tale',n:1,get:V=>V.tales,gold:1000},{id:'t10',name:'Ten friends, one door',text:'Finish ten tales with one hero',n:10,get:V=>V.tales,gold:2e6},{id:'t20',name:'Every ending',text:'Collect 20 keepsakes with one hero',n:20,get:V=>V.tales,gold:1e7},
 {id:'l130',name:'As far as it goes',text:'Reach level 130',n:130,get:V=>V.lvl,gold:3e7},{id:'show',name:'The show is over',text:'Beat Mister Midnight',n:1,get:V=>V.boss.ringmaster||0,gold:6e6},{id:'hour',name:'Out of time',text:'Beat the thirteenth hour',n:1,get:V=>V.boss.clockwarden||0,gold:1.2e7},{id:'end',name:'After the end',text:'Beat The End',n:1,get:V=>V.boss.unmaker||0,gold:3e7},
 {id:'l100',name:'Beyond the clouds',text:'Reach level 100',n:100,get:V=>V.lvl,gold:3e6},{id:'g1',name:'Bigger they are',text:'Beat a weekly giant',n:1,get:V=>sumOf(V.giants),gold:2e3},{id:'g6',name:'Harder they fall',text:'Beat all six giants',n:6,get:V=>Object.keys(V.giants||{}).length,gold:1e6},{id:'p1',name:'It followed me home',text:'Hatch a pet',n:1,get:V=>sumOf(V.pets),gold:500},{id:'p12',name:'Full house',text:'Hatch every kind of pet',n:12,get:V=>Object.keys(V.pets||{}).length,gold:1e6},
 {id:'l10',name:'Finding your feet',text:'Reach level 10',n:10,get:V=>V.lvl,gold:300},{id:'l25',name:'Seasoned',text:'Reach level 25',n:25,get:V=>V.lvl,gold:3000},{id:'l50',name:'Renowned',text:'Reach level 50',n:50,get:V=>V.lvl,gold:4e4},{id:'l80',name:'Living legend',text:'Reach level 80',n:80,get:V=>V.lvl,gold:5e5},
 {id:'k100',name:'Pest control',text:'Beat 100 monsters',n:100,get:V=>sumOf(V.book),gold:150},{id:'k1k',name:'Monster hunter',text:'Beat 1,000 monsters',n:1000,get:V=>sumOf(V.book),gold:3000},{id:'k10k',name:'Scourge of the wilds',text:'Beat 10,000 monsters',n:10000,get:V=>sumOf(V.book),gold:3e5},
 {id:'b1',name:'Giant slayer',text:'Beat a boss',n:1,get:V=>sumOf(V.boss),gold:200},{id:'b25',name:'Boss hunter',text:'Beat 25 bosses',n:25,get:V=>sumOf(V.boss),gold:1e4},{id:'b100',name:'Nobody bosses you',text:'Beat 100 bosses',n:100,get:V=>sumOf(V.boss),gold:2e5},
 {id:'every',name:'One of each',text:'Beat every kind of monster',n:GROUNDS.length,get:V=>GROUNDS.filter(g=>V.book[g.id]).length,gold:4e5},{id:'m5',name:'Expert',text:'Master 5 monsters',n:5,get:V=>GROUNDS.filter(g=>V.book[g.id]>=MASTER).length,gold:2e4},{id:'dragon',name:'Dragon slayer',text:'Beat the Ember Dragon',n:1,get:V=>V.boss.dragon||0,gold:1e6},{id:'phx',name:'Dusk to dawn',text:'Beat the Dawnbringer',n:1,get:V=>V.boss.phoenix||0,gold:3e6},
 {id:'t10',name:'First landing',text:'Reach floor 10 of the endless tower',n:10,get:V=>V.tower,gold:1e4},{id:'t30',name:'Head for heights',text:'Reach floor 30 of the endless tower',n:30,get:V=>V.tower,gold:1e5},{id:'t60',name:'Above the clouds',text:'Reach floor 60 of the endless tower',n:60,get:V=>V.tower,gold:1e6},{id:'t100',name:'Top of the world',text:'Reach floor 100 of the endless tower',n:100,get:V=>V.tower,gold:1e7},
 {id:'set2',name:'Matching pair',text:'Wear 2 pieces of a gear set',n:2,get:V=>V.set,gold:1000},{id:'set4',name:'Dressed for it',text:'Wear 4 pieces of a gear set',n:4,get:V=>V.set,gold:5e4},{id:'mk1',name:'Made to measure',text:'Make a piece of gear from monster parts',n:1,get:V=>V.made||0,gold:500},{id:'mk25',name:'Master crafter',text:'Make 25 pieces of gear from monster parts',n:25,get:V=>V.made||0,gold:2e5},{id:'pt',name:'Better together',text:'Hunt with a party of three',n:3,get:V=>V.party||0,gold:2e4},{id:'sharp',name:'Sharp all over',text:'Wear 5 pieces sharpened to +5',n:5,get:V=>V.sharp,gold:2e4},
 {id:'d1',name:'Good day\'s work',text:'Finish all three daily quests',n:1,get:V=>V.days,gold:500},{id:'d7',name:'Reliable',text:'Finish all daily quests on 7 days',n:7,get:V=>V.days,gold:2e4},{id:'d30',name:'Pillar of the village',text:'Finish all daily quests on 30 days',n:30,get:V=>V.days,gold:5e5},
 {id:'v1',name:'Good neighbor',text:'Buy a village upgrade',n:1,get:V=>sumOf(V.up),gold:200},{id:'v20',name:'Town planner',text:'Buy 20 village upgrades',n:20,get:V=>sumOf(V.up),gold:1e5},
 {id:'j1',name:'Full circle',text:'Begin a new journey',n:1,get:V=>V.star,gold:1e5},{id:'j3',name:'Born to wander',text:'Begin 3 new journeys with one hero',n:3,get:V=>V.star,gold:1e6},{id:'c3',name:'Many hats',text:'Reach level 50 with 3 different classes',n:3,get:V=>Object.values(V.cls).filter(l=>l>=50).length,gold:3e5}];

const Engine=(()=>{
 let G=null,F=null,S=null,muted=false,uid=1;const subs=[];
 // the village: upgrades, monster book and records, kept apart from the heroes
 const blank=()=>({v:1,up:{},book:{},boss:{},ach:{},cls:{},lvl:0,tower:0,set:0,sharp:0,days:0,star:0,giants:{},pets:{},eggs:{},used:{},nest:0,hatched:0,warm:0,born:0,tales:0});let V=blank();
 const best=(k,n)=>{if(n>(V[k]||0))V[k]=n};
 // two copies of a village are joined by keeping the higher number everywhere
 const joinV=(a,b)=>{const o={...a};for(const k in b)o[k]=typeof b[k]==='object'&&b[k]?joinV(o[k]||{},b[k]):typeof b[k]==='number'?Math.max(+o[k]||0,b[k]):o[k]===undefined?b[k]:o[k];return o};
 const emit=(t,d)=>{if(!muted)for(const f of subs)f(t,d||{})};
 const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[ri(0,a.length-1)];
 const cls=()=>CLASSES[G.cls],ground=id=>!id&&G.place==='giant'?GIANTS[G.giant.k]:!id&&G.place==='tower'&&F&&F.floor?F.floor:GROUNDS.find(g=>g.id===(id||G.ground))||GUARDIANS.find(g=>g.id===id)||GIANTS.find(g=>g.id===id);
 const need=l=>Math.round(60*Math.pow(l,2.45)*(l>=80?1+.12*(l-79):1));
 const alive=()=>F.foes.filter(f=>f.hp>0);
 const known=()=>cls().abil.filter(a=>a.lvl<=G.lvl);
 const maxRank=(l=G.lvl)=>MAX_RANK+RANK_AT.filter(x=>l>=x).length;
 const rank=id=>G.ranks[id]||0;
 const path=()=>G.lvl>=PATH_LVL&&PATHS[G.cls].find(p=>p.id===G.path)||null;
 let party=[],allies=[],solo=false; // the other heroes hunting along: their saves, and how they fight right now

 // ---------- items ----------
 function gear(ilvl,rar,slot,inSet){
  slot=slot||pick(Object.keys(SLOTS));
  const b=(3+ilvl*1.7)*RAR[rar].m*rnd(.92,1.08),st={};
  if(slot==='weapon')st.power=b*.62;
  if(slot==='head'){st.armor=b*.75;st.hp=b*1.5}
  if(slot==='chest'){st.armor=b*1.05;st.hp=b*2.1}
  if(slot==='boots'){st.armor=b*.55;st.hp=b*.9;st.haste=b*.18}
  if(slot==='charm'){st.power=b*.26;st.crit=b*.22}
  const set=NOUN[G.cls][slot]||NOUN.any[slot];let name=set[tierOf(ilvl)-1];
  if(rar){const s=pick(SUFFIX);name+=' '+s[0];st[s[1]]=(st[s[1]]||0)+s[2]*(1+ilvl*.32)*(rar*.5+.5)}
  for(const k in st)st[k]=k==='crit'||k==='haste'||k==='regen'?Math.round(st[k]*10)/10:Math.max(1,Math.round(st[k]));
  return{id:'g'+Date.now().toString(36)+(uid++),slot,name,ilvl,rar,st,plus:0,...(inSet||rar===3?{set:pick(Object.keys(SETS))}:{}),val:Math.round((4+ilvl*3.2)*Math.pow(RAR[rar].m,2.2))};
 }
 const rollRar=(luck=0)=>{const r=Math.random();return r<.012+luck*.05?3:r<.1+luck*.25?2:r<.38+luck*.6?1:0};
 const stat=(it,k)=>it&&it.st[k]?it.st[k]*(1+.1*it.plus):0;
 const mates=it=>it&&it.set?Object.values(G.gear).filter(x=>x&&x.set===it.set&&x.slot!==it.slot).length:0; // others worn from the same set
 const score=it=>it?raw(it)*(1+.05*Math.min(3,mates(it))):0;
 const raw=it=>it?stat(it,'power')*4+stat(it,'hp')*.45+stat(it,'armor')*.8+stat(it,'crit')*3+stat(it,'haste')*3+stat(it,'regen')*1.6:0;
 const better=it=>score(it)>score(G.gear[it.slot])+.01;
 const sellMul=()=>1+S.sell;
 const price=x=>Math.max(1,Math.round((typeof x==='string'?ITEMS[x].val:x.val)*sellMul()));
 function stash(it){
  if(G.bag.length<G.bagMax){G.bag.push(it);emit('loot',{gear:it});return}
  // a full bag still makes room for an upgrade by leaving the weakest spare
  const w=G.bag.map((x,i)=>[score(x),i,x]).filter(x=>!better(x[2])).sort((a,b)=>a[0]-b[0])[0];
  if(better(it)&&w){G.bag[w[1]]=it;emit('loot',{gear:it});return}
  emit('full',{gear:it});
 }
 function found(it){
  quest('gear');
  if(G.mule&&!better(it)){const g=Math.max(1,Math.round(price(it)*.5));G.gold+=g;tally('gold',g);emit('mule',{gear:it,g});return}
  tally('gear',1);if(G.bag.length>=G.bagMax)tally('left',1);stash(it);
 }

 // ---------- derived stats ----------
 const lives=h=>{h.born=h.born||0;h.souls=h.souls||0;h.bless=h.bless||{};h.tale=h.tale||{};h.tokens=h.tokens||{};return h},token=k=>(TALES[k.slice(0,-1)]||{end:{}}).end[k.slice(-1)];
 function derive(){
  const c=cls(),m={xp:0,hp:0,armor:0,haste:0,dodge:0,phys:0,spell:0,dmg:0,sell:0,loot:0,leech:0,dot:0,potion:0,rest:0,crit:0,critdmg:0,regen:0,minion:0,killheal:0,killres:0,killgold:0,heal:0,song:0,chain:0,breath:0,opener:0,guard:0};
  const add=(o,n=1)=>{for(const k in o)m[k]+=o[k]*n};
  add(RACES[G.race].mods);for(const p of c.pass)add(p.mods,rank(p.id));if(path())add(path().mods);if(!solo)for(const a of allies)if(a.perk)add(a.perk);
  for(const k in VILLAGE)if(VILLAGE[k].mod)m[VILLAGE[k].mod]+=VILLAGE[k].per*(V.up[k]||0);
  {const t=Object.keys(V.giants||{}).length*.02;m.dmg+=t;m.hp+=t}if(PETS[G.pet]&&V.pets[G.pet])add(PETS[G.pet].mods,petMul(V.pets[G.pet]));const st=Math.min(STAR_MAX,G.star||0);m.dmg+=.05*st;m.hp+=.05*st;m.xp+=.2*st;for(const k in BLESS)if(G.bless[k])add(BLESS[k].mods,G.bless[k]);for(const k in G.tokens){const q=token(k);if(q)add(q.mods)}
  const n={};for(const i of Object.values(G.gear))if(i&&i.set&&SETS[i.set])n[i.set]=(n[i.set]||0)+1;for(const k in n){if(n[k]>1)add(SETS[k].two);if(n[k]>3)add(SETS[k].four);best('set',n[k])}
  best('sharp',Object.values(G.gear).filter(i=>i&&i.plus>=5).length);best('lvl',G.lvl);best('star',G.star||0);best('born',G.born||0);best('tales',Object.keys(G.tokens).length);if(!(V.cls[G.cls]>=G.lvl))V.cls[G.cls]=G.lvl;
  const eq=k=>Object.values(G.gear).reduce((s,i)=>s+stat(i,k),0),l=G.lvl-1;
  S=m;S.sets=n;
  S.maxhp=Math.round((c.hp+c.hpl*l+eq('hp'))*(1+m.hp));
  S.power=(c.pow+c.powl*l+eq('power'))*(1+m.dmg)*(1+m[c.school]);
  S.armorv=Math.round((c.armor+c.armorl*l+eq('armor'))*(1+m.armor));
  S.critv=.05+(c.crit||0)+m.crit+eq('crit')/100;
  S.critm=1.7+m.critdmg+Math.max(0,S.critv-1)*.4;S.critv=Math.min(1,S.critv); // critical chance past 100% turns into critical damage
  S.regen=m.regen+eq('regen')/100;
  S.hastev=1+m.haste+eq('haste')/100;
  G.hp=Math.min(G.hp,S.maxhp);return S;
 }
 const reduce=(a,lv)=>a/(a+45+lv*14);
 const boost=()=>(1+(buff('shout')?.2+.05*rank('shout'):0))*(G.elix.might>0?1.2:1)*(buff('march')?1.15+.03*rank('march'):1)*(buff('laststand')?1.3+.06*rank('laststand'):1)*(buff('dawnwings')?1.25+.06*rank('dawnwings'):1)*(buff('titan')?1.35+.05*rank('titan'):1)*(1+F.chain*S.chain);
 const buff=k=>F.buffs[k]>0;
 const guarded=()=>(buff('titan')?.8:1)*(buff('laststand')?.5-.02*rank('laststand'):1)*(buff('spiritbear')?.75-.01*rank('spiritbear'):1)*(1-S.guard);
 const rankMul=id=>(1+.14*(Math.max(1,rank(id))-1))*(path()?.boost?.[id]||1),cdOf=a=>a.cd-(path()?.cd?.[a.id]||0);

 // ---------- setup ----------
 function create(o){party=[];allies=[];
  G={v:1,id:Math.random().toString(36).slice(2,10),name:o.name,race:o.race,cls:o.cls,lvl:1,xp:0,gold:15,hp:1,res:o.cls==='warrior'?0:100,points:o.race==='human'?1:0,ranks:{},gear:{},bag:[],mats:{},pots:{potion:3,might:0,wisdom:0,clarity:0},elix:{might:0,wisdom:0,clarity:0},path:'',party:[],keep:[],pet:'',giant:null,born:0,souls:0,bless:{},tale:{},tokens:{},
   bagMax:BAG_START,mule:false,kills:Object.fromEntries(GROUNDS.map(g=>[g.id,0])),elites:{},ground:'chicken',place:'town',auto:{},autoAll:true,autoPot:true,stock:null,restock:0,played:0,falls:0,speed:1,star:0,past:{},tower:{best:0,at:0},day:null,pets:{},savedAt:Date.now()};
  G.gear.weapon=gear(1,0,'weapon');for(const a of cls().abil)G.auto[a.id]=true;
  learn();boot();G.hp=S.maxhp;return G;
 }
 function learn(){for(const a of known())if(!G.ranks[a.id]){G.ranks[a.id]=1;if(G.lvl>1)emit('learn',{a})}}
 function boot(){F={phase:G.place==='town'?'town':'seek',t:1,foes:[],minions:[],cds:{},buffs:{},atk:1,gcd:0,shield:0,tgt:null,streak:0,potcd:0,poison:null,burn:null,spores:[],beats:{},encore:[],over:'',held:0,careful:0,chain:0,fire:6,fresh:true,tally:null};derive();muster(true);if(!G.stock)restock()}
 function load(g){party=[];allies=[];G=renamed(g);
  for(const o of[G.pots,G.elix])o.clarity=o.clarity||0;
  if(G.kills.turnip===undefined){const k=G.kills,at=id=>GROUNDS.findIndex(x=>x.id===id),to=[['boar',(k.rat||0)>=40],['bear',(k.boar||0)>=50],['bat',(k.bear||0)>=40]].filter(x=>x[1]||k[x[0]]>0).map(x=>at(x[0])).pop()||0;for(let i=1;i<=to;i++)k[GROUNDS[i-1].id]=Math.max(k[GROUNDS[i-1].id]||0,GROUNDS[i].need)}
  for(const x of GROUNDS)G.kills[x.id]=G.kills[x.id]||0; // heroes saved before an area existed
  for(const a of cls().abil)if(G.auto[a.id]===undefined)G.auto[a.id]=true;
  G.star=G.star||0;G.past=G.past||{};G.tower=G.tower||{best:0,at:0};G.pets=G.pets||{};G.path=G.path||'';G.party=G.party||[];G.keep=G.keep||[];G.pet=G.pet||'';lives(G);if(G.place==='giant')G.place='wild';if(G.place==='tower'&&!G.tower.at)G.place='wild';
  learn();boot();return G}

 // ---------- the party ----------
 // a hero's own numbers, worked out with the same rules, then brought down to no more than 3 levels above the leader
 function muster(fresh){
  const was=new Map(allies.map(a=>[a.id,a])),out=[];
  for(const h of party){const g=G,s=S;let q;solo=true;G=lives(h);h.ranks=h.ranks||{};const hp=h.hp;try{derive();q=S}finally{h.hp=hp;G=g;S=s;solo=false}
   const c=CLASSES[h.cls],A=ALLY[h.cls],L=Math.min(h.lvl,G.lvl+3),down=(b,l)=>(b+l*(L-1))/(b+l*(h.lvl-1)),sk=c.abil.slice(0,5).reduce((n,a)=>n+Math.max(0,(h.ranks[a.id]||1)-1),0)/5,o=was.get(h.id);
   const max=Math.round(q.maxhp*down(c.hp,c.hpl)),a={id:h.id,h,name:h.name,race:h.race,cls:h.cls,lvl:L,max,power:q.power*down(c.pow,c.powl),arm:q.armorv*down(c.armor,c.armorl),crit:q.critv,critm:q.critm,haste:q.hastev,dodge:q.dodge,xp:q.xp,guard:(A.guard||1)*(1-q.guard),heal:q.heal,skill:(1+.14*sk)*(L>=90?1.75:L>=65?1.5:L>=45?1.28:L>=30?1.12:1),perk:A.perk,t:rnd(.4,c.swing),s:rnd(1,A.every)};
   a.hp=o&&!fresh?Math.min(max,o.hp/o.max*max):max;if(o){a.t=o.t;a.s=o.s}out.push(a)}
  allies=out;F.allies=allies;derive();if(allies.length)best('party',allies.length+1)}
 // how much the party adds compared with the hero alone; monsters toughen up to match, but not by all of it
 const extra=()=>allies.reduce((s,a)=>s+Math.max(.15,Math.min(1.1,a.power*a.haste/(S.power*S.hastev))),0);
 function setParty(list){party=list.filter(h=>h&&h!==G&&h.id!==G.id).slice(0,partyRoom());if(F)muster();return party.length}
 const partyRoom=()=>!G?0:PARTY_LVL.filter(l=>G.lvl>=l).length;
 // a companion's blow
 const strike=(a,f,mul,o={})=>hurtFoe(f,mul*(o.plain?1:a.skill),{...o,ally:a,by:'ally'});
 function alliesAct(dt){
  for(const a of allies){if(a.hp<=0)continue;const c=CLASSES[a.cls],A=ALLY[a.cls];a.t-=dt*a.haste;a.s-=dt;
   if(a.t<=0){a.t+=c.swing;const f=target();if(f&&!(f.down>0)){emit('allyHit',{a,f});strike(a,f,c.autoMul||1,{plain:1,holy:a.cls==='cleric'});if(F.phase!=='fight')return}}
   if(a.s<=0){const f=target();if(!f||f.down>0){a.s=.3;continue}
    a.s+=A.every;
    if(A.heal){const hurt=[{hp:G.hp,max:S.maxhp},...allies.filter(x=>x.hp>0)].sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
     if(hurt.hp<hurt.max*.75){const n=hurt.max*A.heal*(1+a.heal)*Math.sqrt(a.skill);if(hurt.id){hurt.hp=Math.min(hurt.max,hurt.hp+n);emit('allyHeal',{a,to:hurt,n})}else{const b=G.hp;mend(n);emit('allyHeal',{a,to:null,n:G.hp-b})}continue}}
    const list=A.aoe?alive():[A.dot?alive().find(x=>!x.dots['a'+a.id]&&!(x.down>0))||f:f];emit('allyCast',{a,list,move:A});
    for(const x of list){if(x.hp<=0)continue;if(A.dot)x.dots['a'+a.id]={left:A.dur,tick:1,mul:A.dot*a.skill/A.dur,ally:a};else strike(a,x,A.mul,{holy:a.cls==='cleric'});if(F.phase!=='fight')return;if(A.stun&&x.hp>0&&!(x.down>0))x.stun=Math.max(x.stun,A.stun)}}}}
 function allyHurt(f,a){
  const l=allies.filter(x=>x.hp>0);if(!l.length)return false;const mine=ALLY[G.cls].pull+.5,sum=l.reduce((s,x)=>s+ALLY[x.cls].pull,0);let r=Math.random()*(mine+sum)-mine;if(r<0)return false;
  const x=l.find(q=>(r-=ALLY[q.cls].pull)<0)||l[l.length-1];if(Math.random()<x.dodge){emit('allyDodge',{a:x});return true}
  a*=(1-reduce(x.arm,f.lvl))*x.guard;x.hp-=a;emit('allyHurt',{a:x,n:a,f});if(x.hp<=0){x.hp=0;emit('allyDown',{a:x})}return true}
 const tend=n=>{for(const a of allies)if(a.hp>0||n>.5)a.hp=Math.min(a.max,a.hp+a.max*n)};
 // companions learn too. A hero far below the monsters gains no more than a monster of its own size would give.
 function allyXp(x,l){for(const a of allies){const h=a.h;if(h.lvl>=LEVEL_CAP)continue;const gap=h.lvl-l;let q=x*(1+a.xp)*Math.min(1,1.5*need(h.lvl)/need(l));if(gap>2)q*=Math.max(.15,1-.22*(gap-2));h.xp+=q;let up=0;
   while(h.lvl<LEVEL_CAP&&h.xp>=need(h.lvl)){h.xp-=need(h.lvl);h.lvl++;h.points++;up++;emit('allyLevel',{a,lvl:h.lvl})}
   if(up){if(F.tally){F.tally.mates=F.tally.mates||{};F.tally.mates[h.name]=(F.tally.mates[h.name]||0)+up}F.regroup=true}}}

 // ---------- damage ----------
 function hurtFoe(f,mul,o={}){
  if(f.hp<=0)return 0;if(f.down>0){emit('miss',{f});return 0}
  if(f.fake){emit('hit',{f,a:Math.max(1,(o.ally||S).power*mul*rnd(.9,1.1)),by:o.by,dot:o.dot,ally:o.ally});if(++f.pops>1){f.hp=0;f.dead=true;emit('poof',{f})}return 0}
  if(buff('titan')&&!o.dot&&!o.ally&&!o.echo&&!o.aoe){for(const x of alive())if(x!==f&&!(x.down>0))hurtFoe(x,mul*.5,{by:'titan',echo:1});if(F.phase!=='fight'||f.hp<=0)return 0}
  if(F.fresh&&!o.dot&&!o.ally){F.fresh=false;if(S.opener){mul*=1+S.opener;emit('opener',{f})}}
  if(o.holy&&(UNDEAD.includes(f.kind)||f.kind==='leviathan'))mul*=1.5;
  const al=o.ally;let a=al?al.power*mul*rnd(.92,1.08):S.power*mul*boost()*(o.manual?1.2:1)*rnd(.92,1.08);const cc=al?al.crit:S.critv+((buff('eagle')?.25+.05*rank('eagle'):0)+(buff('anthem')?.12+.02*rank('anthem'):0)),crit=!o.dot&&(o.crit||!al&&buff('deathmark')||Math.random()<cc);
  if((V.book[f.kind]||0)>=MASTER)a*=1.05;if(crit)a*=al?al.critm:S.critm*(buff('deathmark')?1+.03*rank('deathmark'):1);const kl=al?CLASSES[al.cls]:cls();if(kl.school==='phys')a*=1-reduce(f.arm,G.lvl);
  if(f.faded>0&&!(o.dot&&!MINIONS[o.by]))a*=.25;if(f.shut>0)a*=.25;if(F.inked>0&&!al&&!o.dot&&Math.random()<.35){emit('miss',{f,ink:1});return 0}
  if(f.up>0&&!o.dot&&kl.range==='melee')a*=.4;
  if(f.bark>0){a*=1-ground(f.kind).bark*f.bark;if(crit||(o.dot&&!MINIONS[o.by])||['firebolt','meteor','blast','breath','imp'].includes(o.by)){f.bark--;emit('strip',{f})}}
  a=Math.max(1,a);const full=a;if(f.guard>0){const q=Math.min(f.guard,o.dot&&!MINIONS[o.by]?a*.3:a);f.guard-=q;a-=q;if(f.guard<=0)emit('guardbreak',{f})}
  f.hp-=a;emit('hit',{f,a:full,crit,dot:o.dot,by:o.by,ally:al});if(al){if(f.hp<=0)slay(f);else turns(f);return a}
  const heal=a*(S.leech+(o.leech||0)+(buff('dragonsoul')&&!o.dot?.1:0));if(heal>0)mend(heal,!!o.leech);
  if(f.hp<=0){slay(f);return a}
  const gf=ground(f.kind);
  if(gf.thorns&&!o.dot&&!o.echo&&o.by!=='storm'&&!o.tick){const q=Math.min(S.maxhp*.06,a*gf.thorns);emit('thorns',{f,a:q});scald(f,q);if(F.phase!=='fight')return a}
  turns(f);
  if(!o.dot&&!o.echo&&buff('shade')&&f.hp>0)hurtFoe(f,mul*(.4+.04*rank('shade')),{...o,echo:1});
  return a;
 }
 // some monsters change as they weaken
 function turns(f){const gf=ground(f.kind);
  if(gf.dragon){const k=f.hp<f.max*.33?2:f.hp<f.max*.66?1:0;if(k>(f.ph||0)){f.ph=k;f.cyc=k===1?20:0;f.up=0;f.n=2;emit('phase',{f,n:k})}}
  if(gf.rewind&&!f.back&&!f.small&&f.hp<f.max*gf.rewind){f.back=true;f.hp=f.max*.62;f.dots={};for(const a of known())F.cds[a.id]=Math.max(0,F.cds[a.id]||0)+3;emit('rewind',{f})}
  if(gf.mirage){const k=f.hp<f.max*.36?2:f.hp<f.max*.7?1:0;if(k>(f.mir||0)){f.mir=k;mirage(f)}}}
 // a djinn's false copies: they look the same, hit softly, and go up in smoke after two blows
 function mirage(f){
  const l=[f];for(let i=0;i<2;i++)l.push({...f,id:uid++,fake:true,pops:0,dmg:f.dmg*.2,dots:{},stun:0,slow:0,wind:0,t:rnd(.8,f.spd)});
  F.foes=l.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map((x,i)=>{x[1].i=i;return x[1]});F.tgt=null;emit('mirage',{f,foes:F.foes});
 }
 function mend(a,show){if(F.curse>0)a*=.5;const b=G.hp;G.hp=Math.min(S.maxhp,G.hp+a);if(show&&G.hp-b>=1)emit('heal',{a:G.hp-b});const z=F.phase==='fight'&&F.foes.length?ground(F.foes[0].kind).feast:0,h=(G.hp-b)/S.maxhp;if(z&&h>0)for(const f of alive())if(f.stun<=0){const n=Math.min(f.max-f.hp,f.max*h*z);if(n>0){f.hp+=n;if(h>.03)emit('foeHeal',{f,a:n})}}}
 const flow=()=>1+S.regen+(G.elix.clarity>0?.4:0)+(buff('reel')?.2:0); // how fast rage, mana, essence and the rest come in
 const gain=n=>{G.res=Math.max(0,Math.min(100,G.res+n))};
 const tally=(k,n)=>{if(F.tally)F.tally[k]=(F.tally[k]||0)+n};
 function slay(f){
  const g=ground(f.kind);
  if(g.rise&&!f.rose&&!f.elite&&Math.random()<g.rise){f.rose=true;f.hp=f.max*.4;f.dots={};f.stun=Math.max(f.stun,1);emit('again',{f});return}
  if(g.reborn&&!f.rose){f.rose=true;f.hp=f.max*g.reborn;f.dots={};f.up=0;emit('reborn',{f});scald(f,f.dmg*1.4*(1-reduce(S.armorv,f.lvl)));return}
  if(g.avenge)for(const x of F.foes)if(x!==f&&x.hp>0){x.rage=(x.rage||0)+1;x.dmg*=1+g.avenge;emit('avenge',{f:x})}
  if(f.giant){felled(f);return}
  f.hp=0;f.dead=true;for(const x of F.foes)if(x.fake&&x.hp>0){x.hp=0;x.dead=true;emit('poof',{f:x})}
  const up=G.place==='tower';if(!f.small){if(up)G.past[f.kind]=(G.past[f.kind]||0)+1;else G.kills[f.kind]++;told('kill',f.kind);V.book[f.kind]=(V.book[f.kind]||0)+1;if(V.book[f.kind]===MASTER)emit('master',{g});tally('kills',1);quest('kill',f.kind)}
  if(S.killheal)mend(S.killheal*S.maxhp);if(S.killres)gain(S.killres);
  if(rank('dressing'))for(const m of F.minions)m.hp=Math.min(m.max,m.hp+S.killheal*S.maxhp);
  if(S.killgold){const n=Math.max(1,Math.round(S.killgold*f.lvl*.35*rnd(.6,1.4)));G.gold+=n;tally('gold',n);emit('steal',{n,f})}
  let x=(f.xp!==undefined?f.xp:g.xp*(1+.12*(f.lvl-g.lv[0])))*(f.elite?5:f.small?.2:1)*(1+S.xp)*(G.elix.wisdom>0?1.25:1)*(G.shine>0?1.5:1);
  {const b=x/(1+S.xp)/(G.elix.wisdom>0?1.25:1)/(G.shine>0?1.5:1)*(f.px||1);allyXp(b,f.lvl)}x*=f.px||1;
  const gap=G.lvl-f.lvl;if(gap>2)x*=Math.max(.15,1-.22*(gap-2));
  emit('kill',{f,x});
  const luck=1+S.loot;
  if(g.hoard&&!f.small){const n=Math.max(1,Math.round(fights(f.elite?6:.7)*rnd(.6,1.4)));G.gold+=n;tally('gold',n);emit('purse',{f,n})}
  if(f.purse){const n=f.purse*2;f.purse=0;G.gold+=n;tally('gold',n);emit('purse',{f,n})}
  if(f.loot){G.pots.potion+=f.loot;emit('returned',{f,n:f.loot});f.loot=0}
  if(g.spore)F.spores.push({t:.7,a:f.dmg*g.spore,f});
  if(!f.small&&!up)for(const[id,p]of g.drops)if(Math.random()<p*luck*(f.elite?2:1))mat(id);
  const first=f.elite&&!G.elites[f.kind];if(f.elite){G.elites[f.kind]=(G.elites[f.kind]||0)+1;V.boss[f.kind]=(V.boss[f.kind]||0)+1;quest('boss');told('boss',f.kind);if(g.elite.item)mat(g.elite.item);found(first&&f.kind==='rat'&&!up?gear(5,2,'weapon'):gear(Math.min(GEAR_TOP,f.lvl+1),Math.max(up?2:1,rollRar(1)),0,up||Math.random()<.35));emit('elite',{f,g});if(first&&!up&&f.kind==='chicken'&&!sumOf(V.eggs)&&!sumOf(V.pets)){V.eggs[0]=1;emit('egg',{r:0,first:1})}if(G.lvl>=8&&Math.random()<.12)egg()}
  else if(!f.small&&Math.random()<(up?.12:g.gear)*luck)found(gear(Math.min(GEAR_TOP,f.lvl),rollRar(S.loot*.3)));
  const n=GROUNDS[GROUNDS.indexOf(g)+1];if(n&&!up&&!f.small&&G.kills[f.kind]===n.need)emit('unlock',{g:n});
  getXp(x);if(G.lvl!==F.pl){F.pl=G.lvl;if(allies.length)F.regroup=true}
  if(g.split&&!f.small){const kids=[0,1].map(i=>({...f,id:uid++,name:'Little slime',max:f.max*.3,hp:f.max*.3,dmg:f.dmg*.36/(f.elite?1.45:1),t:rnd(.7,f.spd),stun:0,slow:0,dots:{},elite:false,dead:false,small:true,n:0,i}));F.foes.push(...kids);emit('split',{f,kids})}
  if(!alive().length){F.foes=[];F.streak=0;F.poison=null;F.held=0;F.chill=null;F.curse=0;F.inked=0;F.burn=null;for(const m of F.minions)m.away=0;for(const a of allies)if(a.hp<=0){a.hp=a.max*.35;emit('allyUp',{a})}if(F.regroup){F.regroup=false;muster()}if(F.careful>0)F.careful--;const tired=G.hp<S.maxhp*(F.careful?.88:.6)||allies.some(a=>a.hp<a.max*.3);F.phase=tired?'rest':'seek';F.t=1.3;emit('clear',{tired});if(G.place==='tower')climb()}
 }
 function mat(id){G.mats[id]=(G.mats[id]||0)+1;tally('items',1);emit('loot',{mat:id})}
 function getXp(x){
  if(G.lvl>=LEVEL_CAP){G.xp=0;return}
  tally('xp',x);G.xp+=x;
  while(G.lvl<LEVEL_CAP&&G.xp>=need(G.lvl)){G.xp-=need(G.lvl);G.lvl++;G.points++;tally('levels',1);derive();G.hp=S.maxhp;learn();quest('level');emit('level',{lvl:G.lvl});if(G.vault&&G.lvl>=vaultLvl())openVault()}
  if(G.lvl>=LEVEL_CAP)G.xp=0;
 }
 function hurtMe(f,a){
  // companions and minions can draw the hit
  if(allies.length&&allyHurt(f,a))return false;
  const ms=F.minions.filter(m=>m.hp>0&&!(m.away>0)),big=buff('alpha')&&ms.find(m=>m.kind==='wolf'),pull=ms.reduce((s,m)=>s+m.pull,0)+(big?.3:0);if(big&&Math.random()<pull){emit('soak');return}
  if(Math.random()<pull){const m=ms.length>1&&Math.random()<.3?ms.find(x=>x.kind==='imp')||ms[0]:ms.find(x=>x.kind!=='imp')||ms[0];m.hp-=a*.8;emit('minionHurt',{m,a:a*.8});if(m.hp<=0){F.minions=F.minions.filter(x=>x!==m);emit('minionGone',{m})}return}
  if(buff('sanctuary')){emit('soak');return}
  if(Math.random()<S.dodge+(buff('smoke')?.35+.05*rank('smoke'):0)){emit('dodge');return}
  a*=(1-reduce(S.armorv,f.lvl))*guarded();
  if(F.shield>0){const s=Math.min(F.shield,a);F.shield-=s;a-=s;if(a<=0){emit('soak');return}}
  G.hp-=a;emit('hurt',{a,f});const g=ground(f.kind);
  if(g.chill){const n=Math.min(5,(F.chill?F.chill.n:0)+1);F.chill={n,left:5,by:g.chill};emit('chill',{f,n})}
  if(g.drain&&f.hp>0){f.hp=Math.min(f.max,f.hp+a*g.drain);emit('foeHeal',{f,a:a*g.drain})}
  if(g.sting&&G.hp>0){const q=F.poison,n=Math.min(5,(q&&q.n||0)+1);F.poison={left:5,tick:q?q.tick:1,a:a*g.sting*n,f,n};emit('poisoned',{n})}
  if(g.wither){if(!(F.curse>0))emit('cursed');F.curse=g.wither}
  if(g.swipe&&G.pots.potion>0&&Math.random()<g.swipe){G.pots.potion--;f.loot=(f.loot||0)+1;emit('swipe',{f})}
  if(g.ink&&Math.random()<.3){if(!(F.inked>0))emit('inked');F.inked=g.ink}
  if(g.pilfer&&G.gold>0){const n=Math.min(Math.floor(G.gold),Math.max(1,Math.round(f.lvl*g.pilfer*rnd(.6,1.4))));if(n>0){G.gold-=n;f.purse=(f.purse||0)+n;emit('pilfer',{f,n})}}
  if(g.sap){gain(-g.sap);emit('sap',{f,n:g.sap})}
  if(g.venom&&G.hp>0&&Math.random()<.35){F.poison={left:4,tick:1,a:a*.28,f};emit('poisoned')}if(G.cls==='warrior')gain(5*flow());
  if(G.hp<=0)down(f);return true;
 }
  // damage that cannot be dodged or pushed onto a pet, only blocked and shielded
 function scald(f,a){if(buff('sanctuary')){emit('soak');return}a*=guarded();if(F.shield>0){const s=Math.min(F.shield,a);F.shield-=s;a-=s}G.hp-=a;if(G.hp<=0)down(f)}
 function down(f){ // Saving grace catches one knockout
  if(buff('mercy')){F.buffs.mercy=0;G.hp=S.maxhp*.5;emit('mercy');return false}
  fall(f);return true;
 }
 const purses=()=>{for(const x of F.foes)if(x.purse){G.gold+=x.purse;x.purse=0}}; // only a fox that gets away keeps the coins
 function fall(f){
  purses();for(const x of F.foes)if(x.loot){G.pots.potion+=x.loot;x.loot=0} // a knockout never costs potions
  G.hp=0;G.falls++;for(const a of allies)a.hp=Math.max(a.hp,a.max*.5);tally('falls',1);F.phase='dead';F.t=6;F.careful=25;F.poison=null;F.held=0;F.chill=null;F.curse=0;F.inked=0;F.burn=null;F.foes=[];F.minions=[];F.shield=0;F.buffs={};F.streak++;emit('fall',{f});
  if(G.place==='giant'){const f0=f&&f.giant?f:null,pc=f0?Math.round((1-f0.hp/f0.max)*100):0;G.giant.best=Math.max(G.giant.best,pc);G.place='wild';F.streak=0;emit('giantfall',{pc});return}
  if(G.place==='tower'){const n=G.tower.at;G.place='wild';G.tower.at=0;F.streak=0;F.floor=null;emit('towerfall',{n});return}
  if(F.streak>=2){const i=GROUNDS.findIndex(g=>g.id===G.ground);if(i>0){G.ground=GROUNDS[i-1].id;F.streak=0;emit('retreat',{g:GROUNDS[i-1]})}}
 }

 // ---------- abilities ----------
 const abil=id=>cls().abil.find(a=>a.id===id);
 function ready(a){return a.lvl<=G.lvl&&!(F.cds[a.id]>0)&&G.res>=a.cost}
 function target(){const l=alive();return l.find(f=>f.id===F.tgt&&!(f.down>0))||l.find(f=>!(f.down>0))||l[0]}
 function usable(a){
  if(!ready(a)||F.gcd>0||F.held>0)return false;const t=target();
  if(a.summon)return(F.phase==='fight'||F.phase==='seek')&&!F.minions.some(m=>m.kind===a.summon);
  if(F.phase!=='fight'||!t||(a.pet&&!F.minions.some(m=>!(m.away>0))))return false;
  if(a.heal&&!a.link&&G.hp>=S.maxhp)return false;
  if(t.down>0&&(a.mul||a.dot))return false;if(a.id==='rend')return alive().some(f=>Object.keys(f.dots).length);
  return a.id!=='execute'||t.hp<t.max*.35;
 }
 const slams=()=>(ground().slam||ground().sing)&&(!ground().dragon||alive().some(f=>f.ph>1)); // a dragon only breathes fire at the end
 function wise(a){ // when the hero picks an ability without being told
  const t=target(),n=alive().length;
  switch(a.id){
   case'heavy':return t.hp>S.power*.8;
   case'bash':if(ground().soar&&!ground().dragon&&!ground().giant)return t.up>0;if(ground().shell)return t.shut>0;if(ground().gore)return t.n%3===2;if(slams())return t.wind>0; // stuns are saved for a troll's slam
    return t.hp>S.power*2;
   case'quake':if(ground().soar&&!ground().dragon&&!ground().giant)return t.up>0;if(ground().shell)return t.shut>0;if(ground().gore)return t.n%3===2;if(slams())return t.wind>0;return n>1||t.hp>S.power*4;
   case'stasis':return G.res<55&&(F.cds.meteor>5||F.cds.nova>5)&&(t.hp>S.power*5||n>1);
   case'storm':case'shade':case'balance':return t.hp>S.power*5||n>1;
   case'rend':return alive().reduce((s,f)=>s+owed(f),0)>2.6;
   case'laststand':return G.hp<S.maxhp*.5||t.hp>S.power*14;
   case'dawnwings':return G.hp<S.maxhp*.6||t.hp>S.power*9;
   case'comet':return t.hp>S.power*4;
   case'starfall':case'dread':case'spiritbear':case'deathmark':case'dragonsoul':case'showstopper':return t.hp>S.power*5||n>1;
   case'stampede':return n>1||t.hp>S.power*4;
   case'mercy':return G.hp<S.maxhp*.65||t.hp>S.power*12;
   case'anthem':return!buff('anthem')&&(t.hp>S.power*2||n>1);
   case'cleave':return n>1||G.res>75;
   case'titan':return n>1&&alive().reduce((q,f)=>q+f.hp,0)>S.power*8||t.hp>S.power*10;
   case'falcon':case'soulgate':case'alpha':case'legend':case'stolen':return t.hp>S.power*5||n>1;
   case'blackstar':if(slams())return t.wind>0;return n>1||t.hp>S.power*6;
   case'sanctuary':return G.hp<S.maxhp*.6||t.hp>S.power*8||n>1;
   case'heaven':return F.chain>=CHAIN_MAX&&(t.hp>S.power*4||n>1);
   case'shout':return t.hp>S.power*3||n>1;
   case'aimed':return t.hp>S.power;
   case'trap':return t.hp>S.power*3;
   case'volley':return n>1||G.res>80;
   case'eagle':return t.hp>S.power*4||n>1;
   case'nova':if(slams())return t.wind>0;return n>1||t.hp>S.power*4;
   case'ward':return F.shield<=0&&(G.hp<S.maxhp*.85||ground().id!=='chicken');
   case'chain':return n>1||t.hp>S.power*1.4;
   case'meteor':return n>1||t.hp>S.power*3;
   case'backstab':case'bolt':return t.hp>S.power*.8;
   case'command':return t.hp>S.power;
   case'venom':return!t.dots.venom&&t.hp>S.power*2;
   case'smoke':if(slams()&&t.wind>0)return true;return G.hp<S.maxhp*.8&&(t.hp>S.power*2||n>1);
   case'knives':case'blast':return n>1||G.res>80;
   case'frenzy':return t.hp>S.power*4||n>1;
   case'light':return G.hp<S.maxhp*.72;
   case'calm':return G.hp<S.maxhp*.7||(F.chain<2&&t.hp>S.power*4);
   case'aegis':return F.shield<=0&&(G.hp<S.maxhp*.85||ground().id!=='chicken');
   case'march':case'reel':return!buff(a.id)&&(t.hp>S.power*2||n>1);
   case'smite':case'chord':case'flurry':return t.hp>S.power*.8;
   case'hallow':return n>1||t.hp>S.power*3;
   case'lull':case'judge':if(slams())return t.wind>0;return n>1||t.hp>S.power*3;
   case'finale':return n>1||t.hp>S.power*(cls().abil[4].lvl>G.lvl?99:2.5);
   case'kick':return n>1||G.res>80;
   case'palm':if((slams()&&t.wind>0)||t.up>0||(ground().gore&&t.n%3===2))return true;return F.chain>=4||(F.chain>1&&t.hp<S.power*2);
   case'fists':return F.chain>=CHAIN_MAX;
   case'blight':return alive().some(f=>!f.dots.blight&&f.hp>S.power*1);
   case'siphon':return!t.dots.siphon&&t.hp>S.power*1.5;
   case'plague':return n>1||t.hp>S.power*4;
  }return true;
 }
 const owed=f=>Object.values(f.dots).filter(d=>!d.ally).reduce((s,d)=>s+d.mul*Math.max(0,Math.ceil(d.left)),0); // damage still to come from rots
 const ORDER=['sanctuary','titan','legend','blackstar','stolen','soulgate','falcon','alpha','execute','laststand','mercy','dawnwings','showstopper','dread','spiritbear','starfall','deathmark','dragonsoul','comet','light','calm','shout','march','reel','anthem','balance','shade','storm','quake','stampede','rend','eagle','frenzy','smoke','aegis','stasis','judge','lull','finale','heaven','fists','hallow','palm','wolf','hound','imp','ward','nova','meteor','plague','siphon','blight','venom','cleave','volley','chain','knives','blast','command','backstab','bolt','cuts','kick','smite','chord','flurry','trap','bash','aimed','twin','heavy','firebolt'];
 function cast(id,manual){
  const a=abil(id);if(!a||!usable(a))return false;
  const t=target(),k=rankMul(id),o={manual,by:id,aoe:a.aoe};gain(-a.cost);F.cds[id]=cdOf(a);F.gcd=.9;
  const list=a.aoe?alive():t?[t]:[];emit('cast',{a,list,manual});
  if(id==='shout'){F.buffs.shout=10;gain(25)}
  else if(id==='eagle')F.buffs.eagle=8;
  else if(id==='smoke')F.buffs.smoke=6;
  else if(id==='storm'){F.buffs.storm=8;F.stormT=.5}
  else if(id==='shade')F.buffs.shade=10;
  else if(id==='balance'){F.buffs.balance=8;F.chain=CHAIN_MAX;gain(35+5*rank(id))}
  else if(id==='stasis'){gain(45+5*rank(id));for(const f of alive())if(!(f.down>0))f.stun=Math.max(f.stun,3);for(const q in F.cds)if(q!=='stasis')F.cds[q]=0}
  else if(id==='laststand'){F.buffs.laststand=10;mend(S.maxhp*.25*(manual?1.2:1),true)}
  else if(id==='dawnwings'){F.buffs.dawnwings=12;mend(S.maxhp*.25*(1+S.heal)*(manual?1.2:1),true)}
  else if(a.tick){F.buffs[id]=a.tick.dur;F.beats[id]=a.tick.every*.6;if(id==='blackstar')for(const f of alive())if(!(f.down>0))f.stun=Math.max(f.stun,3)}
  else if(id==='titan'||id==='legend')F.buffs[id]=id==='titan'?14:16;
  else if(id==='sanctuary')F.buffs.sanctuary=6;
  else if(id==='alpha'){F.buffs.alpha=14;let m=F.minions.find(x=>x.kind==='wolf');if(!m){const q=MINIONS.wolf,mm=1+S.minion;m={id:uid++,kind:'wolf',max:S.maxhp*q.hp*mm*rankMul('wolf'),t:.6,spd:q.spd,mul:q.mul*mm*rankMul('wolf'),pull:q.pull};F.minions.push(m);emit('summon',{m})}m.hp=m.max;m.away=0;m.t=Math.min(m.t,.6)}
  else if(id==='stolen'){for(const f of alive())if(!(f.down>0))f.stun=Math.max(f.stun,4);const g=Math.max(1,Math.round(fights(1)));G.gold+=g;tally('gold',g);for(let i=0;i<a.hits;i++){const q=target();if(!q||q.down>0)break;hurtFoe(q,a.mul*k,o);if(F.phase!=='fight')break}}
  else if(id==='rend'){for(const f of alive()){const q=owed(f);f.dots=Object.fromEntries(Object.entries(f.dots).filter(x=>x[1].ally));if(q>0)hurtFoe(f,q*1.25*k*(manual?1.2:1),{dot:1,by:'rend'})}}
  else if(id==='frenzy'){F.buffs.frenzy=10;for(const m of F.minions)m.hp=Math.min(m.max,m.hp+m.max*.5)}
  else if(a.shield||id==='ward')F.shield=S.power*(a.shield||3)*k*(manual?1.2:1)*(1+S.heal);
  else if(a.song)F.buffs[id]=a.song+S.song;
  else if(a.heal)mend(S.maxhp*(a.heal+a.healr*rank(id))*(path()?.boost?.[id]||1)*(manual?1.2:1)*(1+S.heal),true);
  else if(a.summon){
   const mm=(1+S.minion)*k,q=MINIONS[a.summon],m={id:uid++,kind:a.summon,max:S.maxhp*q.hp*mm,t:1,spd:q.spd,mul:q.mul*mm,pull:q.pull};m.hp=m.max;F.minions.push(m);emit('summon',{m});
  }else if(a.dot){
   const l=id==='blight'&&t.dots.blight?[alive().find(f=>!f.dots.blight)||t]:list;
   for(const f of l)f.dots[id]={left:a.dur,tick:1,mul:a.dot*k/a.dur*(1+S.dot)*(manual?1.2:1),leech:a.leech||0};
  }else{const spent=F.chain,more=a.finish?a.per*spent:a.per?a.per*SONGS.filter(buff).length:0;o.holy=a.holy;if(id==='mercy')F.buffs.mercy=20;if(id==='deathmark')F.buffs.deathmark=8;if(id==='dragonsoul')F.buffs.dragonsoul=8;if(id==='showstopper')for(const q of SONGS)F.buffs[q]=20+S.song;if(a.finish){if(!buff('balance'))F.chain=0;emit('finish',{n:spent,a,list})}
   for(const f of list){for(let i=0;i<(a.hits||1);i++)hurtFoe(f,(a.mul+more)*k*(a.pet?1+S.minion:1)*(a.fresh&&f.hp>f.max*.8?a.fresh:1),o);if(f.hp>0){if(a.stun)f.stun=Math.max(f.stun,a.stun);if(a.slow)f.slow=a.slow}}
   if(a.splash)for(const f of alive())if(f!==t&&!(f.down>0))hurtFoe(f,(a.mul+more)*a.splash*k,o);if(buff('legend'))F.encore.push({t:.45,id,m:(a.mul+more)*k*(a.hits||1)*(.42+.03*rank('legend')),aoe:a.aoe})}
  if(a.link)F.chain=Math.min(CHAIN_MAX,F.chain+a.link);
  if(F.phase==='fight'){const f=alive().find(f=>ground(f.kind).mirror&&f.stun<=0);if(f&&Math.random()<ground(f.kind).mirror){emit('mirror',{f});hurtMe(f,f.dmg*.7*rnd(.9,1.1))}}
  return true;
 }

 // ---------- spawning ----------
 const TOUGH={hp:.6,dmg:.3,xp:.18};
 function spawn(){
  if(G.place==='tower'){enterFloor();return}if(G.place==='giant'){enterGiant();return}
  const g=ground(),nxt=GROUNDS[GROUNDS.indexOf(g)+1],elite=Math.random()<ELITE_ODDS&&G.kills[g.id]>=8||!g.zone&&!G.elites[g.id]&&!F.streak&&G.kills[g.id]>=Math.round(nxt.need*.7),top=GROUNDS.indexOf(g)===0&&G.lvl===1&&G.kills.chicken<4?1:g.pack[1],n=elite?1:ri(g.pack[0],top),w=extra();F.foes=[];
  for(let i=0;i<n;i++){
   const l=elite?g.lv[1]:ri(g.lv[0],g.lv[1]),s=1+.13*(l-g.lv[0]),hp=g.hp*s*(elite?3.2:1)*rnd(.93,1.07)*(1+TOUGH.hp*w);
   F.foes.push({id:uid++,kind:g.id,name:elite?g.elite.name:g.tag||g.mob,lvl:l,max:hp,hp,px:1+TOUGH.xp*w,dmg:g.dmg*s*(elite?1.45:1)*(1+TOUGH.dmg*w),spd:g.spd,arm:l*3,t:rnd(.8,g.spd),stun:0,slow:0,dots:{},elite,n:0,i,hid:g.feign||0});
  }
  F.tgt=null;F.phase='fight';F.atk=.4;F.fresh=true;emit('spawn',{foes:F.foes,elite});
 }

 // ---------- the endless tower ----------
 // Each floor is three groups of monsters from anywhere in the world, brought up to the floor's level; every tenth is a guardian.
 // CURVE is how tough a fight usually is at each level, smoothed over neighbouring areas; above 80 it keeps growing.
 const packOf=g=>(g.pack[0]+g.pack[1])/2,goldOf=g=>g.drops.reduce((s,[id,p])=>s+ITEMS[id].val*p,0)*packOf(g);
 const CURVE=GROUNDS.map((g,i)=>{const near=GROUNDS.slice(Math.max(0,i-1),i+2),avg=f=>Math.exp(near.reduce((s,x)=>s+Math.log(f(x)),0)/near.length);return{l:near.reduce((s,x)=>s+(x.lv[0]+x.lv[1])/2,0)/near.length,hp:avg(x=>x.hp*packOf(x)),dps:avg(x=>x.dmg*packOf(x)/x.spd),xp:avg(x=>x.xp*packOf(x)),gold:avg(goldOf)}});
 const GROW={hp:1.07,dps:1.045,xp:1,gold:1.05};
 function curve(l,k){let i=0;while(i<CURVE.length-2&&CURVE[i+1].l<l)i++;const a=CURVE[i],b=CURVE[i+1],t=Math.max(0,Math.min(1,(l-a.l)/(b.l-a.l)));return Math.exp(Math.log(a[k])*(1-t)+Math.log(b[k])*t)*Math.pow(GROW[k],Math.max(0,l-b.l))}
 const towerLevel=n=>27+n,POOL=GROUNDS.filter(g=>!g.dragon&&!g.reborn&&!g.early&&!g.late);
 function setFloor(){const n=G.tower.at;F.floor=n%10?POOL[(n*13+Math.floor(n/10)*5)%POOL.length]:GUARDIANS[(n/10-1)%3];F.left=n%10?TOWER_PACKS:1;emit('floor',{n,g:F.floor})}
 function enterFloor(){
  if(!F.floor)setFloor();const g=F.floor,n=G.tower.at,l=towerLevel(n),boss=!!g.tower,cnt=boss?1:ri(g.pack[0],g.pack[1]),avg=boss?1:packOf(g),w=extra();F.foes=[];
  for(let i=0;i<cnt;i++){const hp=curve(l,'hp')/avg*(boss?2.5:1)*rnd(.93,1.07)*(1+TOUGH.hp*w);
   F.foes.push({id:uid++,kind:g.id,name:boss?g.mob:g.tag||g.mob,lvl:l,max:hp,hp,px:1+TOUGH.xp*w,dmg:curve(l,'dps')/avg*g.spd*(boss?1.12:1)*(1+TOUGH.dmg*w),xp:curve(l,'xp')/avg*(boss?.8:.7),spd:g.spd,arm:l*3,t:rnd(.8,g.spd),stun:0,slow:0,dots:{},elite:boss,n:0,i})}
  F.tgt=null;F.phase='fight';F.atk=.4;F.fresh=true;F.clock=0;emit('spawn',{foes:F.foes,elite:boss});
 }
 // a fight in the tower that drags on past a minute gets steadily more dangerous, so nobody can get stuck
 const tired=()=>G.place==='tower'&&F.clock>60?1+(F.clock-60)/40:G.place==='giant'&&F.clock>150?1+(F.clock-150)/40:1;
 function climb(){
  if(--F.left>0)return;const n=G.tower.at,first=n>G.tower.best,gold=Math.round(curve(towerLevel(n),'gold')*(first?8:1.5)*(n%10?1:3)*(1+S.sell));
  G.gold+=gold;tally('gold',gold);tally('floors',1);quest('floor');if(first){G.tower.best=n;if(n%10===0&&n>V.tower)egg(1);best('tower',n)}
  emit('floordone',{n,first,gold});G.tower.at=n+1;setFloor();
 }

 // ---------- eggs and pets ----------
 // Counted upwards only, so two devices can be joined by the higher number: eggs found and eggs used, one nest after another.
 const eggsOf=r=>Math.max(0,(V.eggs[r]||0)-(V.used[r]||0));
 function egg(low=0){const q=Math.random(),r=Math.max(low,q<.03?3:q<.14?2:q<.42?1:0);V.eggs[r]=(V.eggs[r]||0)+1;tally('eggs',1);emit('egg',{r});return r}
 // the egg in the nest: its kind, and how many monsters it still has to hear beaten
 function nest(){const n=Math.floor(V.nest/10);if(n<=V.hatched)return null;const r=V.nest%10,of=n===1?45:EGGS[r].warm,left=Math.max(0,of-(sumOf(V.book)-V.warm));return{r,left,of}}
 function warm(r){r=+r;if(nest()||!eggsOf(r))return false;V.used[r]=(V.used[r]||0)+1;V.nest=(V.hatched+1)*10+r;V.warm=sumOf(V.book);return true}
 function hatch(){const n=nest();if(!n||n.left)return null;const l=Object.keys(PETS).filter(k=>PETS[k].egg===n.r),fresh=l.filter(k=>!V.pets[k]),id=pick(fresh.length&&Math.random()<.6?fresh:l);V.hatched=Math.floor(V.nest/10);V.pets[id]=(V.pets[id]||0)+1;if(!G.pet)G.pet=id;derive();return id}
 function choosePet(id){G.pet=id&&V.pets[id]?id:'';derive()}
 // ---------- the weekly giant ----------
 // w is the number of the week where the player is; the page passes it in
 const giantOf=w=>((w%GIANTS.length)+GIANTS.length)%GIANTS.length;
 function giantWeek(w){if(G.place==='giant'&&G.giant)return G.giant;if(!G.giant||G.giant.w!==w)G.giant={w,k:giantOf(w),won:0,best:0};return G.giant}
 function enterGiant(){
  const g=GIANTS[G.giant.k],l=G.lvl,w=extra(),hp=curve(l,'hp')*11*Math.exp(-.021*Math.max(0,l-36))*(1+TOUGH.hp*w);
  F.foes=[{id:uid++,kind:g.id,giant:1,name:g.mob,lvl:l,max:hp,hp,xp:curve(l,'xp')*8,px:1+TOUGH.xp*w,dmg:curve(l,'dps')*g.spd*.88*(1+TOUGH.dmg*w),spd:g.spd,arm:l*3,t:g.spd,stun:0,slow:0,dots:{},elite:true,n:0,i:0}];
  F.tgt=null;F.phase='fight';F.atk=.4;F.fresh=true;F.clock=0;emit('spawn',{foes:F.foes,elite:true});
 }
 function felled(f){
  f.hp=0;f.dead=true;emit('kill',{f,x:0});if(F.tally)F.tally.giant=f.name;const g=G.giant,first=!g.won,fresh=!V.giants[f.kind];g.won=1;g.best=100;V.giants[f.kind]=(V.giants[f.kind]||0)+1;V.boss[f.kind]=(V.boss[f.kind]||0)+1;quest('boss');
  const gold=Math.round(fights(first?150:12));G.gold+=gold;tally('gold',gold);let it=null,e=-1;
  if(first){it=gear(Math.min(GEAR_TOP,G.lvl+1),3,0,true);G.bag.push(it);e=egg(1);allyXp(f.xp,G.lvl);getXp(f.xp*(1+S.xp))}
  F.foes=[];F.poison=null;F.burn=null;F.curse=0;F.chill=null;F.inked=0;F.held=0;G.place='wild';F.phase='rest';F.t=1;derive();emit('giantdown',{f,first,fresh,gold,it,egg:e});emit('move');
 }

 // ---------- daily quests ----------
 // Three small jobs a day for each hero. d is the date where the player is, passed in by the page.
 const fights=n=>Math.round(curve(Math.max(1,G.lvl),'gold')*n);
 function daily(d){
  if(G.day&&G.day.d===d)return G.day;
  const near=GROUNDS.filter(g=>open(g)&&g.lv[0]<=G.lvl).slice(-4),kill=g=>({t:'kill',k:g.id,n:packOf(g)>=2?60:packOf(g)>1?40:25}),a=pick(near.slice(-2)),b=near.filter(g=>g!==a),q=[kill(a)];
  const mid=[{t:'boss',n:1},{t:'gear',n:5},{t:'sell',n:Math.max(20,fights(40))},...(G.lvl>5?[{t:'sharpen',n:2}]:[])],end=[...(b.length?[kill(pick(b))]:[]),...(G.lvl>=TOWER_OPEN?[{t:'floor',n:5}]:[]),...(G.lvl<60?[{t:'level',n:1}]:[])];
  q.push(pick(mid));q.push(pick(end.length?end:[{t:'boss',n:2}]));G.day={d,q:q.map(x=>({...x,h:0,got:0})),all:0};return G.day;
 }
 function quest(t,k,n=1){if(!G.day)return;for(const q of G.day.q)if(q.t===t&&(!q.k||q.k===k)&&q.h<q.n){q.h=Math.min(q.n,q.h+n);if(q.h>=q.n){emit('questdone',{q})}}}
 const questPay=()=>Math.max(25,fights(30));
 function questText(q){const g=q.k&&ground(q.k),N=q.n.toLocaleString('en-US');return{kill:()=>`Beat ${N} ${g.many||g.mob.toLowerCase()+'s'}`,boss:()=>q.n===1?'Beat a boss':`Beat ${N} bosses`,gear:()=>`Find ${N} pieces of gear`,sell:()=>`Sell finds or gear for ${N} gold`,sharpen:()=>`Sharpen gear ${N} times`,floor:()=>`Clear ${N} floors of the endless tower`,level:()=>'Gain a level'}[q.t]()}
 function claim(i){const D=G.day,q=D&&D.q[i];if(!q||q.got||q.h<q.n)return null;q.got=1;const gold=questPay();G.gold+=gold;let it=null;
  if(D.q.every(x=>x.got)&&!D.all){D.all=1;V.days++;it=gear(Math.max(1,G.lvl),Math.random()<.15?3:2,0,true);G.bag.push(it);G.pots.wisdom++}return{gold,it}}

 // ---------- a new journey ----------
 const canJourney=()=>G.lvl>=JOURNEY_LVL&&!!G.elites.dragon;
 const vaultLvl=()=>JOURNEY_LVL-10*(G.bless.heir||0);
 // a new start: worn gear goes into the chest, whatever is in the bag is sold
 function restart(){
  party=[];allies=[];for(const k in G.kills){G.past[k]=(G.past[k]||0)+G.kills[k];G.kills[k]=0}G.gold+=G.bag.reduce((n,x)=>n+price(x),0);
  G.star++;G.vault=[...Object.values(G.gear).filter(Boolean),...(G.vault||[])];G.elites={};G.lvl=1;G.xp=0;G.path='';G.points=G.race==='human'?1:0;G.ranks={};G.gear={};G.bag=[];G.ground='chicken';G.place='town';G.tower={best:0,at:0};G.day=null;G.stock=null;G.tale={};
  G.gear.weapon=gear(1,1,'weapon');remember();learn();boot();G.hp=S.maxhp;return true}
 function newJourney(){return canJourney()&&restart()}
 // ---------- through the Moss Gate ----------
 const canRebirth=()=>G.lvl>=REBIRTH_LVL&&!!G.elites.phoenix,rebornPoints=()=>REBORN_POINTS+Math.max(0,Math.floor((G.lvl-REBIRTH_LVL)/10));
 function rebirth(race,c,name){
  if(!canRebirth()||!RACES[race]||!CLASSES[c])return false;const was=G.cls;G.vault=[...Object.values(G.gear).filter(Boolean),...(G.vault||[])];G.gear={};
  if(c!==was){G.vault=G.vault.map(it=>refit(it,was,c));G.auto={};for(const a of CLASSES[c].abil)G.auto[a.id]=true}
  G.race=race;G.cls=c;if(name)G.name=name;G.born++;G.souls+=rebornPoints();restart();G.res=c==='warrior'?0:100;return true}
 // the same piece in the new class's fashion: only its name changes
 function refit(it,a,b){const A=NOUN[a][it.slot],B=NOUN[b][it.slot];if(!A||!B)return it;let i=-1;A.forEach((n,j)=>{if(it.name.startsWith(n)&&(i<0||n.length>A[i].length))i=j});return i<0?it:{...it,name:B[i]+it.name.slice(A[i].length)}}
 // the blessing of Memory lifts a young hero at once
 function remember(){const l=1+5*(G.bless.memory||0);if(G.lvl>=l)return;G.points+=l-G.lvl;G.lvl=l;G.xp=0;
  GROUNDS.forEach((g,i)=>{if(i&&g.lv[0]<l)G.kills[GROUNDS[i-1].id]=Math.max(G.kills[GROUNDS[i-1].id],g.need)});
  derive();for(const q in SLOTS)if(!G.gear[q]||G.gear[q].ilvl<l-4)G.gear[q]=gear(l,1,q);if(G.vault&&G.lvl>=vaultLvl())openVault()}
 function bless(k){if(!BLESS[k]||G.souls<1||(G.bless[k]||0)>=BLESS_MAX)return false;G.bless[k]=(G.bless[k]||0)+1;G.souls--;if(k==='memory'){remember();learn()}if(k==='heir'&&G.vault&&G.lvl>=vaultLvl())openVault();derive();return true}
 // ---------- tales: G.tale[region] = c jobs done, s 1 once a job is taken, h how far it is, e the ending chosen ----------
 const zoneOf=z=>GROUNDS.filter(g=>(g.zone||'fields')===z),taleOf=z=>G.tale[z]||{c:0,s:0,h:0,e:''};
 function tale(z){const q=TALES[z],t=taleOf(z),C=q.ch[t.c],j=C&&C.job,h=j?Math.min(j.n||1,j.t==='bring'?G.mats[j.k]||0:t.h):0,n=j?j.n||1:0;
  return{z,q,...t,job:j,h,n,open:G.lvl>=TALE_LVL&&open(zoneOf(z)[0]),ready:!!(j&&t.s&&h>=n),choose:!j&&!t.e,over:!!t.e}}
 function takeJob(z){const t=tale(z);if(!t.open||!t.job||t.s)return false;G.tale[z]={c:t.c,s:1,h:0,e:''};return true}
 function told(kind,k){for(const z in G.tale){const t=G.tale[z],C=TALES[z]&&TALES[z].ch[t.c];if(!t.s||!C||C.job.t!==kind||C.job.k!==k)continue;const n=C.job.n||1;if(t.h<n&&++t.h>=n)emit('taleready',{z})}}
 function talePay(z){const g=zoneOf(z),l=Math.max(3,Math.min(G.lvl,g[g.length-1].lv[1])),gap=G.lvl-l;return{gold:Math.round(curve(l,'gold')*50),xp:G.lvl>=LEVEL_CAP?0:Math.round(curve(l,'xp')*25*(1+S.xp)*(gap>2?Math.max(.15,1-.22*(gap-2)):1))}}
 function finishJob(z){const t=tale(z);if(!t.ready)return null;if(t.job.t==='bring'){G.mats[t.job.k]-=t.n;if(!G.mats[t.job.k])delete G.mats[t.job.k]}
  const p=talePay(z);G.tale[z]={c:t.c+1,s:0,h:0,e:''};G.gold+=p.gold;tally('gold',p.gold);getXp(p.xp);return{...p,text:t.q.ch[t.c].done}}
 function endTale(z,e){const t=tale(z);if(!t.choose||!(e==='a'||e==='b'))return null;const k=z+e,fresh=!G.tokens[k];G.tale[z]={c:t.c,s:0,h:0,e};G.tokens[k]=1;derive();return{fresh,q:t.q.end[e],egg:egg(1)}}
 // gear left in the chest comes back at level 80, or sooner with a blessing
 function openVault(){const l=G.vault;delete G.vault;for(const it of l){const w=G.gear[it.slot];if(!w||score(it)>score(w)){if(w)G.bag.push(w);G.gear[it.slot]=it}else G.bag.push(it)}derive();G.hp=S.maxhp;emit('vault',{n:l.length})}
 const awayCap=()=>OFFLINE_CAP+3600*(V.up.inn||0);

 // ---------- surprises on the road ----------
 const ROADS=['pig','chest','star','peddler'];
 function roadside(dt){
  const r=F.road;if(r){if(!r.hold&&(r.left-=dt)<=0){F.road=null;emit('roadgone',{k:r.k})}return}
  G.roadT=(G.roadT===undefined?55:G.roadT)-dt;if(G.roadT>0||F.phase==='dead')return;
  const n=G.roads=(G.roads||0)+1,q=Math.random();G.roadT=n<4?rnd(100,140):rnd(170,300);meet(n<5?ROADS[n-1]:q<.32?'pig':q<.62?'chest':q<.82?'star':'peddler')}
 function meet(k){F.road={k,n:0,left:k==='pig'?14:k==='peddler'?60:30};if(k==='peddler')F.road.deals=deals();emit('road',{k});return F.road}
 const weakest=()=>Object.keys(SLOTS).sort((a,b)=>score(G.gear[a])-score(G.gear[b]))[0],cash=n=>{const g=Math.max(2,Math.round(fights(n)));G.gold+=g;tally('gold',g);return g};
 // what a tap on it does
 function touchRoad(){const r=F.road;if(!r)return null;
  if(r.k==='pig'){r.n++;const end=r.n>=5,g=cash(end?9:1.2);if(end)F.road=null;return{k:'pig',n:r.n,gold:g,end}}
  if(r.k==='chest'){F.road=null;const q=Math.random(),one=G.roads<=4;if(!one&&q<.08)return{k:'chest',egg:egg(0),gold:cash(8)};if(one||q<.62){const it=gear(Math.max(2,Math.min(GEAR_TOP,G.lvl+1)),one?2:Math.max(1,rollRar(.5)),one?weakest():0);found(it);return{k:'chest',it,gold:cash(8)}}G.pots.potion+=2;return{k:'chest',pots:2,gold:cash(28)}}
  if(r.k==='star'){F.road=null;G.shine=120;return{k:'star'}}
  r.hold=1;return{k:'peddler',deals:r.deals}}
 // the peddler: three offers, one of them yours
 function deals(){const s=weakest(),it=gear(Math.max(2,Math.min(GEAR_TOP,G.lvl+1)),2,s),l=[{t:'gear',it,cost:Math.round(it.val*1.9)},{t:'pots',n:5,cost:Math.round(POTIONS.potion.cost*2)}],m=Object.keys(G.mats).map(k=>[k,Math.min(12,G.mats[k]-kept(k))]).filter(x=>x[1]>2&&!ITEMS[x[0]].rare).sort((a,b)=>b[1]*ITEMS[b[0]].val-a[1]*ITEMS[a[0]].val)[0];
  l.push(G.lvl>5&&Math.random()<.2?{t:'egg',cost:Math.round(fights(90))}:m?{t:'part',k:m[0],n:m[1],pay:price(m[0])*m[1]*3}:{t:'dust',cost:Math.max(5,Math.round(fights(6)))});return l}
 function deal(i){const r=F.road,d=r&&r.deals&&r.deals[i];if(!d)return null;if(d.t==='gear'&&G.bag.length>=G.bagMax)return null;if(d.cost&&!pay(d.cost))return null;
  if(d.t==='gear')G.bag.push(d.it);else if(d.t==='pots')G.pots.potion+=d.n;else if(d.t==='egg')d.r=egg(1);else if(d.t==='dust')G.shine=180;else{const n=Math.min(d.n,G.mats[d.k]||0);if(!n)return null;G.mats[d.k]-=n;if(!G.mats[d.k])delete G.mats[d.k];G.gold+=d.pay;tally('gold',d.pay)}
  F.road=null;return d}
 const leaveRoad=()=>{if(F.road){F.road.hold=0;F.road.left=Math.min(F.road.left,6)}};

 // ---------- one step ----------
 function tick(dt){
  G.played+=dt;for(const a of allies)a.h.played=(a.h.played||0)+dt;
  for(const k in F.cds)if(F.cds[k]>0)F.cds[k]-=dt*(F.buffs.legend>0?1.3:1);
  F.gcd-=dt;F.potcd-=dt;
  if(F.phase==='town'){G.hp=Math.min(S.maxhp,G.hp+S.maxhp*.25*dt);tend(.25*dt);if(G.cls!=='warrior')gain(25*dt);return}
  for(const k in F.buffs)if(F.buffs[k]>0&&(F.buffs[k]-=dt)<=0&&(k==='blackstar'||k==='sanctuary'))F.over=k;
  for(const k in G.elix)if(G.elix[k]>0)G.elix[k]=Math.max(0,G.elix[k]-dt);
  for(const k in G.elix)if(G.elix[k]<=0&&G.pots[k]>0&&G.useElix&&G.useElix[k]){G.pots[k]--;G.elix[k]=600}
  const c=G.cls;
  if(cls().regen)gain(cls().regen*flow()*dt);else if(c==='archer')gain(9*flow()*dt);else if(c==='mage')gain(5.5*flow()*dt);else if(c==='warlock')gain((4+(F.minions.some(m=>m.kind==='imp'&&!(m.away>0))?1.5:0))*flow()*dt);else if(F.phase!=='fight')gain(-2.5*dt);
  if(F.phase!=='fight'){F.over='';F.encore=[]}
  if(G.shine>0)G.shine=Math.max(0,G.shine-dt);if(!muted&&G.place==='wild')roadside(dt);
  if(F.phase==='dead'){F.t-=dt;if(F.t<=0){G.hp=S.maxhp*.7;F.phase='seek';F.t=1;emit('rise')}return}
  if(F.spores.length){for(const q of F.spores)q.t-=dt;const go=F.spores.filter(q=>q.t<=0);F.spores=F.spores.filter(q=>q.t>0);for(const q of go){const a=q.a*(1-reduce(S.armorv,q.f.lvl));emit('spore',{a});scald(q.f,a);if(F.phase==='dead')return}}
  if(F.burn){const q=F.burn;q.left-=dt;q.tick-=dt;if(q.tick<=0){q.tick+=.5;emit('scorched',{a:q.a});scald(q.f,q.a);if(F.phase==='dead')return}if(q.left<=0)F.burn=null}
  if(F.phase==='rest'){
   F.chain=0;   G.hp+=S.maxhp*.085*(1+S.rest)*dt;if(c!=='warrior')gain(6*dt);
   for(const m of F.minions)m.hp=Math.min(m.max,m.hp+m.max*.1*dt);tend(.12*dt);if(G.hp>S.maxhp)G.hp=S.maxhp;
   if(G.hp>=S.maxhp*.97&&!allies.some(a=>a.hp<a.max*.8)){G.hp=S.maxhp;F.phase='seek';F.t=.5;emit('rested')}return;
  }
  if(F.phase==='seek'){
   G.hp=Math.min(S.maxhp,G.hp+S.maxhp*.02*dt);tend(.06*dt);F.t-=dt;auto();if(F.t<=0)spawn();return;
  }
  // fight
  F.clock=(F.clock||0)+dt;
  if(!alive().length){F.foes=[];F.phase='seek';F.t=.5;return}
  for(const f of alive()){
   for(const k in f.dots){const d=f.dots[k];if(!d)continue;d.left-=dt;d.tick-=dt;if(d.tick<=0){d.tick+=1;if(c==='warlock'&&!d.ally)gain(1.6*flow());hurtFoe(f,d.mul,d.ally?{dot:1,ally:d.ally,by:'ally'}:{dot:1,leech:d.leech,by:k});if(F.phase!=='fight')return}if(d.left<=0)delete f.dots[k]}
  }
  if(F.poison){const q=F.poison;q.left-=dt;q.tick-=dt;if(q.tick<=0&&buff('sanctuary'))q.tick+=1;if(q.tick<=0){q.tick+=1;G.hp-=q.a;emit('sick',{a:q.a});if(G.hp<=0&&down(q.f))return}if(q.left<=0)F.poison=null}
  if(F.curse>0)F.curse-=dt;if(F.inked>0)F.inked-=dt;if(buff('anthem'))mend(S.maxhp*.01*dt);
  if(buff('storm')){F.stormT-=dt;if(F.stormT<=0){F.stormT+=.5;const l=alive().filter(f=>!(f.down>0));if(l.length){const f=pick(l);emit('stormhit',{f});hurtFoe(f,.42*rankMul('storm'),{by:'storm'});if(F.phase!=='fight')return}}}
  for(const a of cls().abil)if(a.tick&&buff(a.id)&&(F.beats[a.id]=(F.beats[a.id]||0)-dt)<=0){const q=a.tick;F.beats[a.id]+=q.every;let l=alive().filter(f=>!(f.down>0));if(!l.length)continue;if(q.one)l=[target()];if(q.rand)l=[pick(l)];emit('beat',{id:a.id,list:l});for(const f of l)if(f.hp>0)hurtFoe(f,q.mul*rankMul(a.id)*(q.rand?1+S.dot:1),{by:a.id,tick:1,crit:q.crit,leech:q.leech});if(F.phase!=='fight')return}
  // a black star and a sanctuary both end in a burst
  if(F.over){const id=F.over,l=alive().filter(f=>!(f.down>0));F.over='';emit('over',{id,list:l});for(const f of l)if(f.hp>0)hurtFoe(f,(id==='sanctuary'?6.5:4)*rankMul(id),{by:id,aoe:1,holy:id==='sanctuary'});if(F.phase!=='fight')return}
  if(F.encore.length){for(const q of F.encore)q.t-=dt;const go=F.encore.filter(q=>q.t<=0);F.encore=F.encore.filter(q=>q.t>0);for(const q of go){const t=target();if(!t)break;const l=q.aoe?alive():[t];emit('encore',{list:l});for(const f of l)if(!(f.down>0))hurtFoe(f,q.m,{by:'legend',aoe:q.aoe,echo:1});if(F.phase!=='fight')return}}
  if(buff('sanctuary'))mend(S.maxhp*.04*(1+S.heal)*dt);
  if(buff('dawnwings'))mend(S.maxhp*.02*(1+S.heal)*dt);
  const quick=S.hastev*(buff('dragonsoul')?1.35+.04*rank('dragonsoul'):1)*(buff('frenzy')?1.35+.05*rank('frenzy'):1)*(buff('reel')?1.16+.04*rank('reel'):1)*(F.chill?1-F.chill.by*F.chill.n:1);if(F.chill&&(F.chill.left-=dt)<=0)F.chill=null;if(F.held>0)F.held-=dt;else F.atk-=dt*quick;
  if(F.atk<=0&&target().down>0)F.atk=.1;
  if(F.atk<=0){const t=target();F.atk+=cls().swing;if(c==='warrior')gain(14*flow());emit('auto',{f:t});if(cls().chain)F.chain=Math.min(CHAIN_MAX,F.chain+1);hurtFoe(t,cls().autoMul||1,{by:'auto',holy:c==='cleric'});if(F.phase!=='fight')return}
  if(S.breath){F.fire-=dt;if(F.fire<=0){F.fire=12;const l=alive();emit('breath',{list:l});for(const f of l)if(f.hp>0)hurtFoe(f,1.5,{by:'breath',dot:1});if(F.phase!=='fight')return}}
  for(const m of F.minions){if(m.away>0){m.away-=dt;if(m.away<=0)emit('spat',{m});continue}m.t-=dt*quick;if(m.t<=0&&target().down>0)m.t=.1;if(m.t<=0){m.t+=m.spd;const t=target();const big=m.kind==='wolf'&&buff('alpha');emit('minionHit',{m,f:t,big,list:big?alive():0});if(big)for(const x of alive()){if(!(x.down>0))hurtFoe(x,m.mul*2.5*rankMul('alpha'),{by:'wolf',dot:1})}else hurtFoe(t,m.mul,{by:m.kind,dot:1});if(c==='hunter')gain(3*flow());if(F.phase!=='fight')return}}
  if(allies.length){alliesAct(dt);if(F.phase!=='fight')return}
  auto();if(F.phase!=='fight')return;
  for(const f of alive()){
   if(f.down>0){f.stun=0;f.down-=dt;if(f.down<=0){f.t=f.spd;emit('burst',{f});hurtMe(f,f.dmg*ground(f.kind).burrow*rnd(.9,1.1));if(F.phase!=='fight')return}continue}
   if(f.stun>0){f.stun-=dt;if(f.wind>0){f.wind=0;f.t=f.spd;emit('interrupt',{f})}if(f.up>0){f.up=0;f.cyc=0;emit('grounded',{f})}if(ground(f.kind).unmake)f.cyc=0;if(f.shut>0){f.shut=0;f.cyc=0;emit('cracked',{f})}if(ground(f.kind).gore)f.n=0;if(ground(f.kind).tend)f.sing=0;continue}
   if(f.slow>0)f.slow-=dt;
   const g=ground(f.kind),gang=g.gang?1+g.gang*(alive().length-1):1,mad=g.enrage&&f.hp<f.max*.3;if(mad&&!f.mad){f.mad=true;emit('enrage',{f})}
   if(g.flee&&!f.elite){f.run=(f.run||0)+dt;if(f.run>g.flee){f.hp=0;f.dead=true;emit('fled',{f,n:f.purse||0});f.purse=0;continue}}
   if(g.call&&!f.small){f.cyc=(f.cyc===undefined?4:f.cyc)+dt;if(f.cyc>g.call&&alive().length<3){f.cyc=0;const p=ground('puppet'),kid={...f,id:uid++,kind:'puppet',name:'Dancing puppet',max:f.max*.1/(f.elite?1.8:1),hp:f.max*.1/(f.elite?1.8:1),dmg:f.dmg*.3,spd:p.spd,t:rnd(.8,p.spd),stun:0,slow:0,dots:{},elite:false,small:true,xp:p.xp,n:0,i:alive().length,cyc:0};F.foes.push(kid);emit('split',{f,kids:[kid],call:1})}}
   if(g.unmake){f.cyc=(f.cyc===undefined?3:f.cyc)+dt;if(f.cyc>g.unmake){f.cyc=0;const had=F.shield>0||Object.values(F.buffs).some(v=>v>0);F.buffs={};F.shield=0;F.encore=[];emit('unmake',{f,had});hurtMe(f,f.dmg*.6);if(F.phase!=='fight')return}}
   if(g.fade){f.cyc=(f.cyc||rnd(0,2))+dt;if(f.faded>0)f.faded-=dt;if(f.cyc>7){f.cyc=0;f.faded=2;f.hid=1;emit('faded',{f})}}
   if(g.shell){f.cyc=(f.cyc===undefined?rnd(2,6):f.cyc)+dt;if(f.shut>0)f.shut-=dt;if(f.cyc>9){f.cyc=0;f.shut=g.shell;emit('shell',{f})}}
   if(g.burrow){f.cyc=(f.cyc===undefined?rnd(2,6):f.cyc)+dt;if(f.cyc>9.5){f.cyc=0;f.down=2.2;f.dots={};emit('burrow',{f});continue}}
   if(g.tend){f.sing=(f.sing===undefined?rnd(0,3):f.sing)+dt;if(f.sing>6){f.sing=0;const w=alive().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(w.hp<w.max*.97){const a=w.max*g.tend;w.hp=Math.min(w.max,w.hp+a);emit('tend',{f,to:w,a})}}}
   if(g.bark){f.grow=(f.grow||0)+dt;if(f.grow>.8){f.grow=0;if((f.bark||0)<8){f.bark=(f.bark||0)+1;emit('bark',{f,n:f.bark})}}}
   if(g.scorch&&(!g.dragon||f.ph>0)){f.heat=(f.heat===undefined?rnd(3,6):f.heat)+dt;if(f.heat>9){f.heat=0;F.burn={left:4,tick:.5,a:f.dmg*g.scorch*(1-reduce(S.armorv,f.lvl)),f};emit('scorch',{f})}}
   if(g.soar&&(!g.dragon||f.ph===1)){f.cyc=(f.cyc===undefined?4:f.cyc)+dt;if(f.up>0)f.up-=dt;if(f.cyc>9){f.cyc=0;f.up=3.2;emit('soar',{f})}}
   if(g.guard){f.cyc=(f.cyc===undefined?9:f.cyc)+dt;if(f.cyc>10){f.cyc=0;f.guard=f.max*g.guard*Math.pow(.85,f.guards||0);f.guards=(f.guards||0)+1;emit('guard',{f})}}
   if(f.wind>0){f.wind-=dt*(f.slow>0?.7:1);if(f.wind<=0){f.t=f.spd;if(g.sing){emit('song',{f});F.held=Math.max(F.held,g.sing);continue}emit('slam',{f});const lands=hurtMe(f,f.dmg*g.slam*tired()*rnd(.9,1.1));if(F.phase!=='fight')return;if(lands&&g.knock){F.held=g.knock;emit('held',{f,flat:1})}}continue}
   if(g.regrow)f.hp=Math.min(f.max,f.hp+f.max*g.regrow*dt);
   f.t-=dt*(f.slow>0?.55:1)*(mad?1.4:1)*(g.ramp?Math.min(1.9,1+g.ramp*f.n):1)*(g.wound?Math.max(.6,1.8-.16*(f.turns||0)):1)*(g.rush?1+g.rush*(alive().length-1):1)*(g.dragon&&f.ph>1?1.3:1);
   if(f.t<=0&&g.slam&&(!g.dragon||f.ph>1)&&f.n%3===2){f.n++;f.wind=2.3;emit('windup',{f});continue}
   if(f.t<=0&&g.sing&&f.n%4===3){f.n++;f.wind=2.3;emit('windup',{f,song:1});continue}
   if(f.t<=0&&g.gulp&&f.n%4===3){f.n++;f.t+=f.spd;const m=F.minions.find(x=>x.kind!=='imp'&&!(x.away>0))||F.minions.find(x=>!(x.away>0));if(m){m.away=4;m.hp=Math.max(1,m.hp-m.max*.15);emit('gulp',{f,m})}else{F.held=1.7;emit('held',{f})}continue}
   if(f.t<=0&&g.wound&&(f.turns=(f.turns||0)+1)>8){f.turns=0;f.t=2.4;emit('rewound',{f});continue}
   if(f.t<=0&&g.juggle&&f.n%3===2){f.t+=f.spd;f.n++;for(let i=0;i<3;i++){emit('foeHit',{f,big:i===2,torch:i+1});hurtMe(f,f.dmg*tired()*g.juggle*rnd(.88,1.12));if(F.phase!=='fight')return}continue}
   if(f.t<=0){f.t+=f.spd;f.n++;if(g.tangle&&f.n%4===3){const l=known().filter(a=>!(F.cds[a.id]>0)&&!a.summon);if(l.length){const a=pick(l);F.cds[a.id]=g.tangle;emit('tangle',{f,a})}}const lurk=g.ambush&&f.hid&&!(f.faded>0),big=g.charge&&f.n%4===0||g.gore&&f.n%3===0||lurk;if(lurk)f.hid=0;emit('foeHit',{f,big});hurtMe(f,f.dmg*gang*tired()*(big?lurk?g.ambush:g.gore||2:1)*rnd(.88,1.12));if(F.phase!=='fight')return}
  }
  if(G.autoPot&&G.hp<S.maxhp*.35)drink();
 }
 function auto(){
  if(!G.autoAll||F.gcd>0)return;
  for(const id of ORDER){const a=abil(id);if(a&&G.auto[id]&&usable(a)&&wise(a)){cast(id);return}}
 }
 function drink(){
  if(G.pots.potion<1||F.potcd>0||G.hp<=0||G.hp>=S.maxhp)return false;
  G.pots.potion--;F.potcd=8;tally('potions',1);mend(S.maxhp*.45*(1+S.potion),true);emit('drink');return true;
 }

 // ---------- moving about ----------
 const open=g=>{const i=GROUNDS.indexOf(g);return i===0||G.kills[GROUNDS[i-1].id]>=g.need};
 function go(place){
  if(place==='tower'){if(G.lvl<TOWER_OPEN)return false}else if(place==='giant'){if(G.lvl<GIANT_LVL||!G.giant)return false}else if(place!=='town'&&!open(ground(place)))return false;
  purses();F.road=null;F.foes=[];F.shield=0;F.buffs={};F.poison=null;F.held=0;F.chill=null;F.curse=0;F.inked=0;F.burn=null;F.floor=null;if(place!=='tower')G.tower.at=0;
  if(place==='giant'){G.place='giant';G.hp=S.maxhp;for(const a of allies)a.hp=a.max;G.res=cls().school==='phys'&&G.cls==='warrior'?0:100;F.cds={};F.streak=0;F.phase='seek';F.t=1.8}
  else if(place==='tower'){if(G.hp<=0)G.hp=S.maxhp*.3;G.place='tower';G.tower.at=Math.floor(G.tower.best/10)*10+1;F.left=0;F.streak=0;F.phase='seek';F.t=1.6;setFloor()}
  else if(place==='town'){if(G.hp<=0)G.hp=1;G.place='town';F.phase='town';F.minions=[]}
  else{const g=ground(place);if(!open(g))return false;if(G.hp<=0)G.hp=S.maxhp*.3;if(G.ground!==g.id)F.streak=0;G.place='wild';G.ground=g.id;F.phase='seek';F.t=1.2}
  emit('move');return true;
 }

 // ---------- town ----------
 function restock(){
  G.stock=[];const slots=Object.keys(SLOTS).sort(()=>Math.random()-.5).slice(0,4);
  for(const s of slots){const it=gear(Math.max(1,G.lvl+ri(-1,1)),Math.random()<.18?2:Math.random()<.5?1:0,s);it.cost=Math.round(it.val*4.2+12);G.stock.push(it)}
  G.restock=G.played+600;
 }
 const pay=n=>{if(G.gold<n)return false;G.gold-=n;return true};
 const Shop={
  sellMat(id,all,some){const n=some||(all?G.mats[id]:1);if(!G.mats[id])return 0;const g=price(id)*n;G.mats[id]-=n;if(!G.mats[id])delete G.mats[id];G.gold+=g;quest('sell',0,g);return g},
  sellMats(){let g=0;for(const id of Object.keys(G.mats)){const n=G.mats[id]-kept(id);if(n>0)g+=Shop.sellMat(id,true,n)}return g},
  sellGear(id){const i=G.bag.findIndex(x=>x.id===id);if(i<0)return 0;const g=price(G.bag[i]);G.bag.splice(i,1);G.gold+=g;quest('sell',0,g);return g},
  weaker(){return G.bag.filter(x=>!better(x))},
  sellWeak(){return Shop.weaker().reduce((s,x)=>s+Shop.sellGear(x.id),0)},
  bagCost(){return G.bagMax>=BAG_MAX?0:Math.round(40*Math.pow(1.9,(G.bagMax-BAG_START)/4))},
  buyBag(){const c=Shop.bagCost();if(!c||!pay(c))return false;G.bagMax+=4;return true},
  muleCost:180,buyMule(){if(G.mule||!pay(180))return false;return G.mule=true},
  buyGear(id){const i=G.stock.findIndex(x=>x.id===id),it=G.stock[i];if(!it||G.bag.length>=G.bagMax||!pay(it.cost))return false;delete it.cost;G.stock.splice(i,1);G.bag.push(it);return it},
  restockCost(){return 10+G.lvl*5},buyRestock(){if(!pay(Shop.restockCost()))return false;restock();return true},
  sharpCost(it){return it.plus>=5?0:Math.round((10+it.ilvl*7)*(1+it.plus*.8)*RAR[it.rar].m)},
  sharpen(slot){const it=G.gear[slot];if(!it||it.plus>=5||!pay(Shop.sharpCost(it)))return false;it.plus++;derive();quest('sharpen');return it},
  buildCost(k){const n=V.up[k]||0;return n>=VILLAGE[k].max?0:VILLAGE_COST[n]},
  build(k){const c=Shop.buildCost(k);if(!c||!pay(c))return false;V.up[k]=(V.up[k]||0)+1;derive();return V.up[k]},
  buyPot(id,n=1){if(!pay(POTIONS[id].cost*n))return false;G.pots[id]+=n;return true}
 };
 function equip(id){const i=G.bag.findIndex(x=>x.id===id);if(i<0)return;const it=G.bag[i],old=G.gear[it.slot];if(old)G.bag[i]=old;else G.bag.splice(i,1);G.gear[it.slot]=it;derive();return it}
 function equipBest(){let n=0;for(const s in SLOTS){const b=G.bag.filter(x=>x.slot===s).sort((a,b)=>score(b)-score(a))[0];if(b&&better(b)){equip(b.id);n++}}return n}
 function train(id){if(G.points<1||rank(id)>=maxRank())return false;const a=abil(id);if(a&&a.lvl>G.lvl)return false;G.ranks[id]=rank(id)+1;G.points--;derive();return true}
 // the first choice is free; changing it later costs gold
 const pathCost=()=>G.path?G.lvl*G.lvl*25:0;
 function setPath(id){if(G.lvl<PATH_LVL||G.path===id||!PATHS[G.cls].some(p=>p.id===id)||!pay(pathCost()))return false;G.path=id;derive();return true}
 // ---------- crafting ----------
 // each region's four monsters give boots, a charm or headgear, body armor and a weapon. Made at the hero's own level, so old regions stay useful.
 function recipe(g){
  const zone=g.zone||'fields',C=CRAFT[zone];if(!C)return null;const i=GROUNDS.filter(x=>(x.zone||'fields')===zone).indexOf(g),slot=g.make||['boots',C[1],'chest','weapon'][zone==='fields'?['chicken','rat','boar','bear'].indexOf(g.id):i],lvl=Math.min(GEAR_TOP,Math.max(g.lv[1]+1,G.lvl)),k=(packOf(g)>2?1.5:packOf(g)>1?1.2:1)*(1+Math.max(0,lvl-g.lv[1]-1)/25);
  return{g,slot,set:C[0],lvl,need:g.drops.map(([id],j)=>[id,Math.round([10,6,3][j]*k)]),trophy:g.elite.item,gold:Math.round((4+lvl*3.2)*6)}}
 const canCraft=(r,best)=>r.need.every(([id,n])=>(G.mats[id]||0)>=n)&&G.gold>=r.gold&&(!best||G.mats[r.trophy]>0)&&G.bag.length<G.bagMax;
 function craft(gid,best){
  const g=GROUNDS.find(x=>x.id===gid),r=g&&recipe(g);if(!r||!canCraft(r,best))return null;pay(r.gold);
  const use=(id,n)=>{G.mats[id]-=n;if(G.mats[id]<=0)delete G.mats[id]};for(const[id,n]of r.need)use(id,n);if(best)use(r.trophy,1);
  const it=[0,1,2].map(()=>gear(r.lvl,best?3:2,r.slot,1)).sort((a,b)=>raw(b)-raw(a))[0];it.set=r.set;G.bag.push(it);V.made=(V.made||0)+1;return it}
 // parts put aside for a recipe are left alone by "sell all"
 const kept=id=>{let n=0;for(const k of G.keep){const g=GROUNDS.find(x=>x.id===k),r=g&&recipe(g);if(!r)continue;for(const[m,q]of r.need)if(m===id)n+=q;if(r.trophy===id)n+=1}for(const z in G.tale){const t=tale(z);if(t.s&&t.job&&t.job.t==='bring'&&t.job.k===id)n+=t.n}return Math.min(n,G.mats[id]||0)};
 function forget(){let n=0;for(const a of cls().abil){const r=rank(a.id);if(r>1){n+=r-1;G.ranks[a.id]=1}}for(const p of cls().pass){n+=rank(p.id);delete G.ranks[p.id]}G.points+=n;derive();return n}

 // for testing: bring a hero up to a level, with plain gear and the road open
 function jump(l){if(l<=G.lvl)return false;G.points+=l-G.lvl;G.lvl=l;G.xp=0;
  GROUNDS.forEach((g,i)=>{if(i&&g.lv[0]<=l)G.kills[GROUNDS[i-1].id]=Math.max(G.kills[GROUNDS[i-1].id],g.need)});
  derive();for(const s in SLOTS){const it=gear(l,1,s);if(better(it))G.gear[s]=it}learn();derive();G.hp=S.maxhp;restock();return true}

 // ---------- time away: the same rules, run fast and silent ----------
 function away(sec){
  sec=Math.min(sec,awayCap());if(sec<1)return null;
  if(G.place==='town')go(G.ground);
  F.tally={sec,from:G.lvl};if(G.place==='tower')F.tally.floor=G.tower.at;muted=true;const dt=.2,from=G.tower.best;
  for(let t=0;t<sec;t+=dt)tick(dt);
  muted=false;const r=F.tally;if(G.tower.best>from)r.best=G.tower.best;F.tally=null;F.foes=[];if(F.phase==='fight'){F.phase='seek';F.t=1}
  if(G.restock<G.played)restock();return r;
 }
 return{maxRank,rebornPoints,meet,touchRoad,deal,leaveRoad,canRebirth,rebirth,bless,vaultLvl,tale,takeJob,finishJob,endTale,talePay,token,giantGold:()=>Math.round(fights(150)),eggsOf,egg,nest,warm,hatch,choosePet,giantWeek,giantOf,setParty,partyRoom,extra,path,setPath,pathCost,recipe,canCraft,craft,kept,cdOf,get allies(){return allies},on:f=>subs.push(f),jump,create,load,tick,away,go,cast,usable,drink,equip,equipBest,train,forget,derive,restock,gear,open,need,score,better,price,stat,rank,rankMul,known,abil,target,alive,Shop,ground,
  get V(){return V},setVillage(v){V=joinV(joinV(blank(),V),v||{});if(G)derive();return V},joinVillage:joinV,awayCap,towerLevel,daily,claim,questText,questPay,newJourney,canJourney,mates,
  get G(){return G},get F(){return F},get S(){return S},buff,flow,reduce};
})();
if(typeof module!=='undefined')module.exports={REBIRTH_LVL,RANK_AT,BLESS,BLESS_MAX,REBORN_POINTS,TALES,TALE_LVL,GIANTS,GIANT_LVL,PETS,EGGS,PET_MAX,petMul,JOURNEY_LVL,PATHS,PATH_LVL,ALLY,CRAFT,LEVEL_CAP,Engine,GROUNDS,CLASSES,RACES,SLOTS,SETS,VILLAGE,ACHIEVEMENTS,GUARDIANS,VILLAGE_COST,TOWER_OPEN};
