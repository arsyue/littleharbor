// A journey joins three places. The first item in each workshop travels to its neighbour.
function word(name, answers, gloss, prompt, clue, usage, feedback) {
  const [word, ...accept] = answers.split('|')
  return {label:name, word, accept, gloss, prompt, clue, usage, product:gloss, after:feedback}
}
function exchange(name, line, translation, responses, reply, correction) {
  return {name, line, translation, responses, reply, correction}
}
function place(id, title, english, person, note, translation, items, instruction, useHint) {
  return {id, title, english, person, note, translation, items, instruction, useHint, journey:true}
}
export const voyages = [
  {
    id:'lantern', title:'河灯邮差', english:'A Light for Pip', badge:'流萤灯',
    opening:'今晚，米拉要把一封信送到小岛。沿河的灯都亮了，唯独小船 Pip 的灯还是空的。去桥两边找人帮忙吧。',
    goal:'替 Pip 做一盏河灯，找到收信的船。',
    places:[
      place('quay','星桥渡口','Starbridge Ferry',
        exchange('Mira',
          'Pip is the only boat without a light. We have a lamp frame, but we still need a cover and a tiny light inside. Can you help?',
          '只有 Pip 没有灯。我们有灯架，还差灯罩和里面的小灯。你能帮忙吗？',
          ['I will ask both shops for help.','I will take the frame away and leave.','I will turn off all the lights.'],
          'Thank you! Take the white sheet to the shop with a clock. Bring the little power cell back to the paper shop.',
          'The other boats can keep their lights. Look for a way to finish ours.'),
        'Boat list. Rose has a red flag and one window. Pip has a red flag and two windows. Fern has a green flag and two windows. Pick the flag first, then the number of windows.',
        '船只登记表。Rose 挂红旗，有一扇窗。Pip 挂红旗，有两扇窗。Fern 挂绿旗，有两扇窗。先选旗，再选窗户数量。',
        [
          word('渡口小船','float|drift','漂浮','Our little boat stays on top of the water. It does not sink. What can it do?','浮在水面上，和 sink 意思相反。','Empty boats float on the water.','小船稳稳浮在桥下。'),
          word('灯架','hang','悬挂','The lantern has a loop at the top. Use the hook above the boat. What can you do to the lantern?','用顶端的环把灯挂在钩子上。','Hang the light above the boat.','灯罩展开了，暖光落在船头。')
        ]),
      place('paper','折纸铺','The Paper House',
        exchange('June',
          'Rain came through the roof. The sheets on the floor are wet. Only the ones on the high shelf are dry. Which ones should we use?',
          '屋顶漏雨了。地上的纸都湿了，只有高架上的还是干的。该用哪些？',
          ['The wet ones on the floor.','The dry ones on the shelf.','None. Let us use water.'],
          'Good choice. Take a sheet to the clock shop. The little lamp here still needs power.',
          'Wet sheets tear easily. Which ones stayed out of the rain?'),
        'The clock shop needs a sheet to make the cover. My small lamp has two metal ends but no power. The boat we want flies the same colour as a ripe strawberry.',
        '钟表铺需要一张薄纸来做灯罩。我的小灯有两个金属接头，但没有电。那艘船的旗子和成熟的草莓同色。',
        [
          word('高架','paper','纸','You can write on a sheet of this. It comes from trees. What material is it?','用来写信、画画和折飞机的材料。','I drew a bird on the paper.','拿到了一张干燥的白纸，可以送去钟表铺。'),
          word('工具篮','tape|sticky tape|adhesive tape','胶带','I come in a roll. One side is sticky. You can use me to hold two pieces of a broken box together. What am I?','一卷单面带黏性的东西，能固定两件物品。','I fixed the box with tape.','胶带放在了灯座旁，能固定松动的接头。'),
          word('小灯座','shine|glow|light up','发光','The power is on. At night the stars do this in the sky. What can the lamp do now?','星星、灯和太阳都能做的事，填动词。','The little lights shine in the dark.','接头固定好了，小灯亮了！把它带回渡口。')
        ],'Give me something from the other shop that supplies power. Then I can fix it in place with the sticky roll.','交给 June 一件能为小灯供电的物品。'),
      place('chime','钟表铺','The Clock Shop',
        exchange('Kit',
          'The clock has stopped. Its old power cell is empty. I found two new ones. The long one will not fit inside the lamp. Which should I give you?',
          '钟停了，旧电池没电了。我找到两节新的，长的那节装不进小灯。你要哪节？',
          ['The empty one.','The longer one.','The short new one.'],
          'Keep the short one for June. Bring me a dry sheet so I can make the cover.',
          'It has to be new, and it has to fit.'),
        'Make two equal sides for the lantern. Keep the sharp tool here. The boat by the bridge has a pair of windows. A pair means two.',
        '灯罩两边要一样大。把锋利的工具留在铺里。桥边的船有一对窗户，一对就是两个。',
        [
          word('零件抽屉','battery|cell','电池','I store power. Put me in a toy or a small clock to make it work. What am I?','放进玩具、时钟里供电的小东西。','The clock needs a new battery.','拿到短电池，折纸铺的灯座正需要它。'),
          word('裁纸桌','scissors|a pair of scissors','剪刀','I have two blades and two holes for your fingers. I open and close to cut things. What am I?','两片刀刃，两个指孔，英语通常用复数。','Use the scissors to cut a circle.','Kit 把工具留在桌上，裁出了圆角模板。'),
          word('折叠模具','fold','折叠','Bring the left edge of the sheet over to meet the right edge. Do not cut it. What do you do to the sheet?','把两边对齐，沿中间的线对折。','Fold the letter in half.','两边完美重合，做出了星星图案的灯罩。')
        ],'I need a thin, dry material that lets light through. Bring it from the other shop.','从折纸铺拿来能透光的干燥材料。')
    ],
    products:['小灯','星形灯罩'],
    finale:{tip:'Find Pip. Select the flag colour, then the number of windows.', options:['Green','Red','1','2'], order:[1,3],
      reason:'折纸铺提示草莓的颜色，钟表铺说有一对窗户。渡口登记表里只有 Pip 同时符合。',
      line:'Look, Pip has a light! A little girl on the island is waving at us. She has been waiting all year for this letter.',
      end:'Pip 载着星灯出发了。对岸有个小女孩，举起一盏一模一样的灯。'}
  },
  {
    id:'ascent', title:'追风计划', english:'Above the Snowline', badge:'云端风标',
    opening:'风暴封住了山口，谷底的学校失去了天气预报。Elin 找到一个旧气球，能不能让它带着温度记录仪穿过云层？',
    goal:'组装气象球，在风向改变之前放飞。',
    places:[
      place('summit','雪脊放飞场','Summit Launch',
        exchange('Elin',
          'The valley lost its weather feed. Our balloon can carry one instrument. We need to know how cold the air is above the clouds. What should we measure?',
          '山谷的天气数据中断了。气球只能带一台仪器。我们要知道云层上方有多冷。应当测什么？',
          ['The weight of the balloon.','Air temperature at high altitude.','The distance to the village.'],
          'Exactly. The workshop has a protective case. The weather hut has a measuring device. Each team needs a part from the other.',
          'Distance and weight are useful, but neither tells us how cold it is.'),
        'Launch board. At dawn the wind blows from the west at twelve kilometres per hour. At noon it blows from the east at seven. At dusk it blows from the west at nine. The balloon drifts with the wind.',
        '放飞记录。黎明吹西风，风速十二公里每小时。中午吹东风，风速七公里每小时。黄昏吹西风，风速九公里每小时。气球随风移动。',
        [
          word('折起的球囊','inflate|fill|blow up','充气','The balloon lies flat. Pump gas into it until it expands. Which verb means to fill something with gas so that it grows in size?','给瘪掉的气球或轮胎充气，填动词。','We must inflate the balloon before launch.','气球鼓起来了，固定绳还拴在锚点上。'),
          word('放飞架','launch|release|send up','发射、放飞','The case and the instrument are secure. We are ready to ___ the weather balloon into the sky. Which verb also describes sending a rocket into space?','正式把气球或火箭送上天空。','They will launch the balloon at sunset.','放飞架已上电。设定时段和飘移方向。')
        ]),
      place('loom','山腰工坊','Canvas Workshop',
        exchange('Ivy',
          'The instrument must stay dry. This thick cloth absorbs water. The thinner fabric keeps rain out, even when stretched. Which one would you choose?',
          '仪器要保持干燥。厚布会吸水，薄布即使拉伸也能挡雨。该用哪种？',
          ['The thinner fabric.','The absorbent cloth.','Both, soaked in water.'],
          'Yes. Take the spare fabric to the weather hut. My case still needs the metal fastener stored there.',
          'Thickness alone does not tell us whether rain will get through.'),
        'The case has passed its wind test at ten kilometres per hour. Any wind stronger than that may tear the fabric. The launch team must choose a speed at or below this limit.',
        '外壳通过了每小时十公里的风力测试。更大的风可能扯破面料，必须选不超过这个上限的风速。',
        [
          word('防雨布卷','waterproof|watertight|impermeable','防水的','Water cannot pass through this fabric even in heavy rain. Complete the label with a single adjective. “Fully ___ outdoor cover.”','完全不让水透过，形容词，可由 water 开头。','My hiking jacket is waterproof.','取下一块防雨布，带去气象屋保护测量元件。'),
          word('缝制台','needle|sewing needle','缝衣针','This slender metal tool has a tiny opening called an eye. Thread passes through that opening. Name the tool.','有针眼、可以穿线的缝纫工具。','She pushed the thread through the eye of a needle.','Ivy 缝好外壳，留下一个能开合的接口。'),
          word('外壳支架','fasten|secure|attach|fix','扣紧','Complete the instruction with a verb meaning to secure something firmly. “Please ___ the safety strap with the metal clip.”','把带子扣紧，乘飞机系安全带时也用这个动词。','Please fasten your seat belt.','外壳扣紧了。气流再也吹不开这条带子。')
        ],'Choose the metal part that holds the case shut and can be opened again without cutting anything.','选择气象屋里的可反复开合的金属扣件。'),
      place('weather','云海气象屋','Weather Hut',
        exchange('Rowan',
          'I want to compare readings from two instruments. One is in direct sunlight. The other is in the shade. How can we make this a fair comparison?',
          '两台仪器一台在阳光下，一台在阴影里。怎样公平地比较它们的读数？',
          ['Heat the sunny instrument.','Discard the lower reading.','Place both in the same shade.'],
          'That controls the effect of sunlight. Take this spare clip to Ivy and bring back some fabric to protect the device.',
          'Sunlight changes the reading. Keep the conditions the same for both.'),
        'The school lies east of the ridge. The balloon must travel towards the school. A west wind starts in the west and carries objects east. An east wind does the reverse.',
        '学校在山脊东侧，气球必须向学校移动。西风从西边吹来，把物体带向东边，东风相反。',
        [
          word('备件盒','clip|clasp|buckle|fastener','夹扣','This small metal object grips several sheets of paper together. You can remove it without making a hole. What is it?','可以夹住纸张、随时取下的金属小夹子。','A metal clip holds the notes together.','拿到了金属夹扣，工坊的外壳可以合上了。'),
          word('测温平台','sensor|detector|probe','传感器','A small electronic component detects changes in temperature and sends a signal to a computer. Name this component.','感知环境变化并输出信号的电子元件。','A sensor detects changes in the air.','两台仪器读数吻合，可以装进吊舱。'),
          word('测量吊舱','protect|shield|guard|shelter','保护','Complete the instruction. “Use the cover to ___ the device from rain.” Choose a verb that means to keep it safe from damage.','和 from 连用，指让某物免受伤害。','Thick gloves protect your hands from the cold.','防雨套包好了仪器，气球可以携带它飞行。')
        ],'Select the material from the workshop that prevents rain from reaching the electronics.','选用工坊里能阻止雨水渗入的材料。')
    ],
    products:['轻质外壳','测温吊舱'],
    finale:{tip:'Choose a safe departure, then predict the direction of travel.',options:['Dawn','Noon','Dusk','West','East'],order:[2,4],
      reason:'工坊限制风速不超过 10，气象屋要求向东。黎明风太强，中午风向相反，只有黄昏的西风能带它向东。',
      line:'A message from the school! The first reading just arrived. The children can see the balloon above the eastern ridge.',
      end:'第一条温度曲线出现在学校的屏幕上。山谷里的孩子跑出教室，抬头看到了云层间的橙色小点。'}
  },
  {
    id:'haven',title:'洄游之约',english:'The Quiet Passage',badge:'潮汐之心',
    opening:'一只戴着旧追踪器的海龟被送回救护湾。定位信号显示两条截然不同的洄游路线。Ada 想在放归之前查明原因。',
    goal:'核对追踪器与栖息地记录，选出放归水道。',
    places:[
      place('sanctuary','静湾救护站','Haven Sanctuary',
        exchange('Ada',
          'Our receiver places the turtle in two bays at once. The tag may be faulty, or another animal may be transmitting on the same channel. What should we do before drawing a conclusion?',
          '接收器显示海龟同时在两处海湾。也许标签故障，也可能有别的动物使用同一频道。做结论前该怎么做？',
          ['Assume both locations are genuine.','Ignore the less convenient result.','Test the tag and check the habitat survey.'],
          'Agreed. The lab needs a field specimen. The field team needs a tracking device from the lab. We should compare both records.',
          'We have competing explanations. We need independent checks.'),
        'Passage survey. Kelp has twelve nesting sites and six boats per hour. Opal has ten sites and two boats per hour. Drift has eight sites and one boat per hour. All three passages are open at dawn and dusk.',
        '水道调查。Kelp 有十二处巢址，每小时六艘船。Opal 有十处，每小时两艘船。Drift 有八处，每小时一艘船。三条水道在黎明和黄昏都开放。',
        [
          word('接收器','discrepancy|inconsistency|mismatch|disagreement','不一致、出入','The two location reports should agree, yet they differ. Supply a noun for this unexplained difference. “We need to investigate the ___ between the two reports.”','本应一致的报告出现了差异，常与 between 连用，目标词以 dis 开头。','There was a discrepancy between the two accounts.','不一致的时段已经标记，可以与两地的记录比对。'),
          word('放归浮台','rehabilitate|restore to health','康复救护','The team helped an injured animal regain the ability to live independently. Which verb describes this work? “The team worked for months to ___ the turtle before its return to the wild.”','使受伤动物恢复独立生存的能力，填动词。','Volunteers rehabilitate injured seabirds.','两套数据吻合。检修记录和康复报告已经归档，等待选择水道。')
        ]),
      place('kelp','海草调查区','Seagrass Meadow',
        exchange('Nia',
          'We surveyed a large meadow for an hour and a small one for ten minutes. The larger meadow yielded more sightings. Does that alone prove a higher density?',
          '调查大草甸用了一小时，小草甸只有十分钟。大草甸的目击数更多，仅凭此就能证明密度更高吗？',
          ['No. Area and observation time both differ.','Yes. Any larger count proves it.','Yes, because the survey lasted longer.'],
          'Exactly. Compare equal areas for equal periods. Take a specimen to the lab, and bring me a working transmitter.',
          'An extra fifty minutes could produce more sightings even at the same density.'),
        'The nesting team excludes any passage with fewer than ten sites. Among the eligible passages, choose the one with the least traffic. Samples must be compared over equal periods.',
        '调查组排除巢址不足十处的水道。余下水道中，选船只流量最小的一条。比对样本需要采用同样长的观测时段。',
        [
          word('采样篮','specimen|sample','标本、样品','A single blade of seagrass was collected, labelled and sent for scientific examination. What noun describes this individual object kept for study?','专门收集并保存供研究的单个生物样本。','Each specimen has its own identification number.','取到有编号的海草标本，送去实验舱核实栖息地。'),
          word('样方框','density|population density','密度','A survey counts individuals per square metre. What quantity expresses the number of individuals per unit area?','单位面积内的个体数量，填名词。','We measured the density of young plants.','样方面积统一了，两个站点的数据可以直接比较。'),
          word('迁徙记录器','monitor|track|observe','持续监测','“We will ___ changes in the turtle’s position every hour for a month.” Which verb means to observe and record something systematically over time?','一段时间内持续、系统地跟踪记录，填动词。','Researchers monitor migration throughout the season.','记录器收到海龟标签的独立信号，确认了它实际经过的水域。')
        ],'Which item from the lab can broadcast a signal over a distance so that we can follow movement?','从实验舱带来可以远距离发送信号的电子设备。'),
      place('hydro','水声实验舱','Acoustics Lab',
        exchange('Noor',
          'A test tag and the turtle’s tag share a channel. We turned off the test tag and the second track vanished. What does that observation support?',
          '测试标签和海龟标签共用频道。关闭测试标签后，第二条轨迹消失。这支持什么解释？',
          ['The turtle travelled faster than expected.','The extra track came from our test equipment.','Both habitats disappeared.'],
          'That explains the duplicate track. Take a spare unit to the meadow. Bring back a labelled plant sample for the independent habitat check.',
          'Only the test equipment was switched off. Which signal changed at the same time?'),
        'Traffic noise falls below the monitoring threshold only after sunset. Use the first available departure after sunset. The dawn boat leaves just before sunrise, and the dusk boat leaves just after sunset.',
        '船只噪声只在日落后低于监测阈值，请选日落后的第一个班次。本调查站将 dawn 班安排在日出前，dusk 班安排在日落后。',
        [
          word('备用发射机','transmitter|radio transmitter|beacon','发射器','The receiver picks up a radio signal. Name the electronic device at the other end that sends it. Form a noun from transmit.','从 transmit 派生出表示发送信号的设备的名词，留意双写。','The transmitter sends a signal every minute.','拿到了独立频道的备用设备，可交给海草区的 Nia。'),
          word('质控台','calibrate|recalibrate','校准','Before taking measurements, we compare the instrument with a known standard and adjust its readings. Which verb describes this procedure?','对照标准值调整仪器，使示数准确。','Technicians calibrate the equipment before each survey.','检测仪的读数已经校准，等待有编号的海草进入样本槽。'),
          word('比对槽','verify|confirm|validate|check','核实','Use an independent sample to establish whether a claim is true. Complete the sentence. “We must ___ that the plant belongs to this habitat.”','用独立材料核实说法，目标动词以 v 开头。','We need to verify the origin of the sample.','标本的编号与独立调查一致，打印出了栖息地验证单。')
        ],'Insert the labelled biological material from the meadow. An electronic component cannot establish which plants grow there.','放入海草区采集的、带编号的生物材料。')
    ],
    products:['追踪记录','栖息地验证单'],
    finale:{tip:'Select the eligible passage with the least traffic, then the first departure after sunset.',options:['Drift','Opal','Kelp','Dawn','Dusk'],order:[1,4],
      reason:'Drift 只有 8 处巢址。Opal 与 Kelp 达到 10 处门槛，前者船流更小。日落后的首个班次是 Dusk。',
      line:'The turtle is on her way. We have one clear signal now. A week later, a single trail of flipper marks appeared on the beach.',
      end:'救护湾的闸门打开了。七天后，巡护员在沙滩上看到一行新鲜的鳍印，海龟回到了出生的地方。'}
  }
]
export function allItems(voyage) {
  return voyage.places.flatMap(place => place.items)
}
export function linesFor(voyage) {
  const lines = {}
  for (const p of voyage.places) {
    const person = p.person
    lines[p.id+'-talk'] = person.line
    lines[p.id+'-reply'] = person.reply
    lines[p.id+'-wrong'] = person.correction
    lines[p.id+'-journal'] = p.note
    if (p.instruction) lines[p.id+'-request'] = p.instruction
    p.items.forEach((item, i) => {
      lines[p.id+'-q'+i] = item.prompt
      lines[p.id+'-use'+i] = item.word+'. '+item.usage
    })
  }
  lines[voyage.id+'-final'] = voyage.finale.line
  lines[voyage.id+'-task'] = voyage.finale.tip
  return lines
}
