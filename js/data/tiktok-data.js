/* ============================================================
   Tommy's Tunes — TikTok library
   Source of truth for every TikTok clip we surface on the site.

   One clip can appear in several places. Tag it and the pages pick it up:
     people:   ['richie']        -> shows on /person/richie/
     services: ['co2-guns']      -> shows on /service/co2-guns/
   Both arrays can hold more than one slug, and a clip with empty arrays
   sits here unused until someone tags it.

   HOW TO ADD ONE: open the post on tiktok.com, copy the number at the end
   of the URL (.../video/7667019507885559053) into `id`, write a caption in
   our own voice rather than pasting the hashtags, then tag it.

   `views` is a snapshot for our own prioritising, not shown on the site.
   `shelved` means Xander looked at it and said no. Leave those alone; they are
   kept so nobody re-proposes them later.
   `pinned` forces a clip to the top ahead of the view ordering, for the ones we
   want seen first regardless of how they performed. `pinned: true` pins it on
   every page it is tagged to; `pinned: ['slug']` pins it on those pages only.
   ============================================================ */

window.TIKTOK_DATA = [
  {
    id: '7667019507885559053',
    caption: 'A bride and groom who put Mario Kart on the ballroom screens.',
    views: '3.6M',
    people: [],
    services: ['weddings'],
    featured: true,
  },
  {
    id: '7673306294203337997',
    caption: 'Boys against girls, and the whole room sang along.',
    views: '186.3K',
    people: ['leo'],
    services: ['weddings'],
    featured: true,
  },
  {
    id: '7674399844835888397',
    caption: 'The transition people keep asking Rich about.',
    views: '19.4K',
    people: ['richie'],
    services: [],
  },
  {
    id: '7679454491388693774',
    caption: 'Rich reading the floor and going somewhere nobody expected.',
    views: '2977',
    people: ['richie'],
    services: [],
  },
  {
    id: '7681468205969198350',
    caption: 'Rich locking in behind the booth.',
    views: '1708',
    people: ['richie'],
    services: [],
  },
  {
    id: '7682079990120205582',
    caption: 'Smooth mix, no gap in the floor.',
    views: '832',
    people: ['richie'],
    services: [],
  },
  {
    id: '7679112687753694477',
    caption: 'Curtis walking a reception entrance in on the sax.',
    views: '603',
    people: ['curtis'],
    services: ['saxophonist'],
  },
  {
    id: '7672438145849298190',
    caption: 'A saxophone beat drop, played live over the set.',
    views: '786',
    people: ['mark'],
    services: ['saxophonist'],
  },
  {
    id: '7672110097790799118',
    caption: 'Sax over the dance floor, mid-reception.',
    views: '904',
    people: ['mark'],
    services: ['saxophonist'],
  },
  {
    id: '7678513362828856589',
    caption: 'A first dance on the cloud.',
    views: '555',
    people: [],
    services: ['dancing-on-cloud'],
    pinned: ['dancing-on-cloud'],
  },
  {
    id: '7680700134480432397',
    caption: 'CO2 guns turning a reception into a nightclub.',
    views: '574',
    people: [],
    services: ['co2-guns'],
  },
  {
    id: '7680316321044647182',
    caption: 'The couple said the CO2 guns were worth it. They were.',
    views: '580',
    people: [],
    services: ['co2-guns'],
  },
  {
    id: '7678034411819994381',
    caption: 'Ending the night with a CO2 sendoff.',
    views: '484',
    people: [],
    services: ['co2-guns'],
  },
  {
    id: '7677633130005564686',
    caption: 'Introducing the new Mr. and Mrs.',
    views: '2852',
    people: ['leo'],
    services: ['weddings'],
  },
  {
    id: '7675475125017349389',
    caption: 'The groom picked her up and the room lost it.',
    views: '2875',
    people: ['anderson'],
    pinned: ['anderson'],
    services: ['weddings'],
  },
  {
    id: '7679212373550386446',
    caption: 'A bridal party that brought its own energy.',
    views: '623',
    people: [],
    services: ['weddings'],
  },

  /* --- Untagged. Real posts, no home yet. Add a slug to either array and
     they appear. The two mariachi clips have nowhere to go until there's a
     mariachi service page. --- */
  { id: '7674021866587131150', caption: 'MC Joe keeping the energy up.', views: '2128', people: ['joe-cip'], services: [] },
  { id: '7673667987634785549', caption: 'I want to dance with somebody.', views: '1798', people: ['leo'], services: ['weddings'] },
  { id: '7679861910795242765', caption: 'A mechanical bull at a wedding.', views: '1693', people: [], services: [], shelved: 'not a real bull, shows nothing about what we do' },
  { id: '7672900990466624782', caption: 'They sang the whole thing to each other.', views: '1070', people: [], services: ['weddings'] },
  { id: '7675163306457369870', caption: 'A mariachi band through dinner.', views: '948', people: [], services: [], shelved: 'mariachi, not useful in our context' },
  { id: '7675860340965428493', caption: 'Mariachi following the couple through the room.', views: '777', people: [], services: [], shelved: 'mariachi, not useful in our context' },
  { id: '7676610460711439629', caption: 'A stick pony at a wedding.', views: '792', people: [], services: [], shelved: 'stick pony, no' },
  { id: '7676245781547846926', caption: 'The helicopter on the dance floor.', views: '721', people: [], services: [], shelved: 'helicopter, same as the bull' },
  { id: '7681109263342718221', caption: 'Two families becoming one.', views: '650', people: ['joe-cip'], services: [] },
  { id: '7682571326908828941', caption: 'Curtis playing an upbeat one right on the dance floor.', views: '646', people: ['curtis'], services: ['saxophonist'] },
  { id: '7681789440603262222', caption: 'A fairytale reception.', views: '642', people: [], services: ['weddings'] },
  { id: '7678861314818624781', caption: 'A Guyanese family and a St. Lucian family becoming one.', views: '596', people: [], services: ['weddings'] },
  { id: '7679552230566956302', caption: 'Who did it better.', views: '580', people: [], services: [], shelved: 'not a strong video' },
  { id: '7683163942545329421', caption: 'Rich pulling off a transition nobody saw coming.', views: '536', people: ['richie'], services: [] },
  { id: '7680678676584893710', caption: 'Married on her birthday.', views: '505', people: [], services: [], shelved: 'not a strong video' },
  { id: '7678743474794941710', caption: 'The bride grabbed the mic for a song she loves.', views: '486', people: [], services: ['weddings'] },
  { id: '7678162374456626445', caption: 'Packed floor, all night.', views: '450', people: [], services: ['weddings'] },

  /* --- Second pass 2026-09-09: the rest of the account. The profile grid only
     loads ~33 at a time, so the first import missed these 54. --- */
  { id: '7671082351987936526', caption: 'The groomsmen brought WWE belts to the wedding.', views: '6126', people: [], services: ['weddings'] },
  { id: '7665854575965981966', caption: 'Joe Cip. pulling the energy out of the room.', views: '6117', people: ['joe-cip'], services: [] },
  { id: '7611942649309842702', caption: 'A guest vocalist sitting in with us at the Melograno wedding.', views: '4495', people: [], services: [], shelved: 'guest vocalist, cut' },
  { id: '7525714610800954679', caption: 'A Thursday wedding at the Piermont.', views: '3256', people: [], services: ['weddings'] },
  { id: '7658072468099271950', caption: 'Pat on the drums. Not your average wedding.', views: '2671', people: ['pat'], services: ['percussionist', 'weddings'] },
  { id: '7661058214997314829', caption: 'Nobody stays seated when Queen comes on.', views: '2587', people: [], services: ['weddings'] },
  { id: '7511095224509287723', caption: 'Blakeley and Christopher, the new Mr. and Mrs. Wood.', views: '2529', people: [], services: ['weddings'] },
  { id: '7585349862867127607', caption: 'A packed night at Fox Hollow.', views: '2439', people: [], services: ['weddings'] },
  { id: '7605356801718013198', caption: 'Come see us.', views: '2436', people: [], services: [], shelved: 'cut' },
  { id: '7663610999899000077', caption: 'Leo commanding a room.', views: '2161', people: ['leo'], services: [] },
  { id: '7593097754964938039', caption: 'An average night at Fox Hollow.', views: '1917', people: [], services: ['weddings'] },
  { id: '7656924865210993933', caption: 'A fairytale wedding, on the cloud and under the sparklers.', views: '1663', people: [], services: ['dancing-on-cloud', 'cold-sparklers', 'weddings'], pinned: ['dancing-on-cloud'] },
  { id: '7671705166009109774', caption: 'Mike N. calling everyone in around the couple.', views: '1632', people: ['mike-n'], services: ['weddings'] },
  { id: '7520665663581523230', caption: 'Northport senior prom.', views: '1594', people: [], services: [], shelved: 'prom, cut' },
  { id: '7585332914641030431', caption: 'A first dance in the middle of the cloud.', views: '1571', people: [], services: ['dancing-on-cloud'] },
  { id: '7670680786428759310', caption: 'Joe Cip. getting every hand in the room up.', views: '1468', people: ['joe-cip'], services: ['weddings'] },
  { id: '7620883942014520606', caption: 'Kevin had his boys locked in at Larkfield.', views: '1366', people: [], services: [], shelved: 'cut' },
  { id: '7671328642902887693', caption: 'A DJ who is into the music changes the whole wedding.', views: '1328', people: [], services: [], shelved: 'cut' },
  { id: '7641339123797593357', caption: 'Pat on the kit while the floor sings along.', views: '1256', people: ['pat'], services: ['percussionist', 'weddings'] },
  { id: '7668110150217043214', caption: 'The bridesmaids put on a whole performance.', views: '1245', people: [], services: ['weddings'] },
  { id: '7666581018144492813', caption: 'To the window, to the wall.', views: '1229', people: [], services: ['weddings'] },
  { id: '7641333992901446925', caption: 'Mark S. and the energy a saxophone adds.', views: '1194', people: ['mark-s'], services: ['saxophonist'] },
  { id: '7632082034449566990', caption: 'The one song you don\'t want to leave a wedding without hearing.', views: '1149', people: [], services: ['weddings'] },
  { id: '7657692231364545805', caption: 'Sunset, and the two of them.', views: '1125', people: [], services: ['weddings'] },
  { id: '7667685280014519565', caption: 'A room full of people having the night they wanted.', views: '1090', people: [], services: ['weddings'] },
  { id: '7639834799556807950', caption: 'Ready to celebrate with us.', views: '1070', people: [], services: ['weddings'] },
  { id: '7658468581054745869', caption: 'Anderson on the decks with Mike on the mic.', views: '1015', people: ['anderson', 'mike'], services: ['weddings'] },
  { id: '7641729642151316766', caption: 'Taylor Swift at the Old Field Club. Must play or do not play.', views: '1008', people: [], services: ['weddings'] },
  { id: '7668476119762357517', caption: 'PJ, and reason number 302 to hire an energetic MC.', views: '951', people: ['pj'], services: ['weddings'] },
  { id: '7669531049587690766', caption: 'We like our dance floors active.', views: '935', people: [], services: ['weddings'] },
  { id: '7666174659041201421', caption: 'Mario Kart at your wedding. Would you.', views: '926', people: [], services: [], shelved: 'duplicate Mario Kart, cut' },
  { id: '7665122898163633421', caption: 'The top five Joe Cip. moments.', views: '879', people: [], services: [], shelved: 'silly, not right for the site' },
  { id: '7669902160271789326', caption: 'Joe Cip. sending his love out to the floor.', views: '845', people: ['joe-cip'], services: [] },
  { id: '7662160015976959245', caption: 'Tuned In, volume one. Joe Cip. on the mic, Rich on the decks, the cloud and the sparklers.', views: '838', people: ['joe-cip', 'richie'], services: ['weddings', 'dancing-on-cloud', 'cold-sparklers'], pinned: ['richie', 'cold-sparklers'] },
  { id: '7668843051317546254', caption: 'Rich cooking again.', views: '755', people: ['richie'], services: [] },
  { id: '7665522418781392141', caption: 'Take us to the promised land, Joe.', views: '755', people: ['joe-cip'], services: [] },
  { id: '7668372544231116045', caption: 'Whose grandpa has this much swag.', views: '750', people: [], services: [], shelved: 'grandpa swag, cut' },
  { id: '7617972366638894350', caption: 'Kerrie and Stephen, married in March.', views: '750', people: [], services: ['weddings'] },
  { id: '7657310431563812110', caption: 'Live drums over the set.', views: '736', people: ['joe-i'], services: ['percussionist'], pinned: ['percussionist'] },
  { id: '7661775586720976142', caption: 'Weddings bring out the best in us.', views: '728', people: [], services: ['weddings'] },
  { id: '7659907676972911886', caption: 'A Taylor Swift moment that gave the room chills.', views: '708', people: [], services: ['weddings'] },
  { id: '7669205277471771918', caption: 'Everybody\'s favorite DJ at it again.', views: '675', people: ['richie'], services: [] },
  { id: '7663248481695354126', caption: 'Every wedding needs a good DJ.', views: '636', people: [], services: ['weddings'] },
  { id: '7608643528075398414', caption: 'The moment the floor lights up and the party levels up.', views: '623', people: [], services: ['dance-floor'] },
  { id: '7661555810186562830', caption: 'Curtis making you feel every note.', views: '619', people: ['curtis'], services: ['saxophonist'] },
  { id: '7662490902153219342', caption: 'Rich working like a wizard.', views: '612', people: ['richie'], services: [] },
  { id: '7660688147260476685', caption: 'Curtis playing through the limbo.', views: '611', people: ['curtis'], services: ['saxophonist'] },
  { id: '7659548167490243853', caption: 'Fourth of July weekend, flags and all.', views: '580', people: [], services: ['weddings'] },
  { id: '7659180980359499022', caption: 'Live drums on the funk soul brother.', views: '566', people: ['joe-i'], services: ['percussionist'] },
  { id: '7663884871793675534', caption: 'Serious hands on the drums.', views: '548', people: ['joe-i'], services: ['percussionist'] },
  { id: '7664729434099911950', caption: 'Tuned In, volume two.', views: '466', people: [], services: ['weddings'] },
  { id: '7662914765227937038', caption: 'We found John Summit\'s biggest fan at a wedding.', views: '417', people: [], services: ['weddings'] },
  { id: '7660286292332219661', caption: 'Tag that guy.', views: '415', people: [], services: ['weddings'] },
  { id: '7651328322592443661', caption: 'Knicks fans at a wedding during the finals.', views: '387', people: [], services: [], shelved: 'Knicks clip, quality is too poor' },

  /* --- Third pass 2026-09-21: everything posted since the second pass. Two of
     these came in squarish, with letterbox bars top and bottom. Per Xander they
     keep the bars rather than being cropped to fill, so the posters stay the
     whole frame. --- */
  { id: '7684444976968699150', caption: 'Born just in time to cut the mozzarella.', views: '4478', people: [], services: ['weddings'] },
  { id: '7686984150724775181', caption: 'Leo on intros, and a bouquet caught like a football.', views: '2370', people: ['leo'], services: ['weddings'] },
  { id: '7685507295568006414', caption: 'Mike on the mic, Rich on the decks.', views: '2329', people: ['mike', 'richie'], services: ['weddings'] },
  { id: '7684810501431266573', caption: 'Rich doing what he does behind the booth.', views: '2002', people: [], services: [], shelved: 'Xander pulled it from Rich\'s page' },
  { id: '7686646219065642253', caption: 'Joe Cip. running the introductions.', views: '1622', people: ['joe-cip'], services: ['weddings'], pinned: ['joe-cip'] },
  { id: '7685058414761790734', caption: 'Curtis on the sax, trading off with the mic.', views: '1419', people: ['curtis'], services: ['weddings', 'saxophonist'] },
  { id: '7683893069061590286', caption: 'A slow one, sung with feeling.', views: '1266', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7685778370226933006', caption: 'A Jets chant at a wedding, pushups and all.', views: '797', people: [], services: ['weddings'] },
  { id: '7687307160304258318', caption: 'Leo leading the Footloose line dance.', views: '658', people: ['leo'], services: ['weddings'] },
  { id: '7687654499120401677', caption: 'A first dance on the cloud.', views: '616', people: [], services: ['weddings', 'dancing-on-cloud'], pinned: ['dancing-on-cloud'] },
  { id: '7686248739379399950', caption: 'Mike N. on intros, and the flowers got spiked.', views: '543', people: ['mike-n'], services: ['weddings'] },
  { id: '7685889245600419086', caption: 'When the song you grew up on comes on.', views: '417', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7687996919435545869', caption: 'Joe Cip. on the mic for a reception people swear is staged.', views: '2', people: ['joe-cip'], services: ['weddings'] },
  /* --- Fourth pass 2026-09-28: everything posted since the third pass. All six
     are wedding clips; Xander tagged the people and asked for weddings on every
     one regardless. Sources came in 9:16 already, so the posters are straight
     resizes with no crop. --- */
  { id: '7689668261520215310', caption: 'Leo on the mic, and the shoes came off.', views: '2969', people: ['leo'], services: ['weddings'] },
  { id: '7689887658453093645', caption: 'Joe Cip. on a wedding classic.', views: '2519', people: ['joe-cip'], services: ['weddings'] },
  { id: '7690283553145343245', caption: 'Leo singing a piece of it himself.', views: '1845', people: ['leo'], services: ['weddings'] },
  { id: '7688812641141165326', caption: 'Joe Cip. spinning through an introduction.', views: '735', people: ['joe-cip'], services: ['weddings', 'dance-floor'], pinned: ['joe-cip'] },
  { id: '7689167609094229261', caption: 'Curtis on the sax, out over the floor.', views: '697', people: ['curtis'], services: ['weddings', 'dance-floor'] },
  { id: '7688524244094962958', caption: 'A bride and groom having a blast.', views: '669', people: [], services: ['weddings'] },
  /* --- Fifth pass 2026-10-12: everything posted since the fourth pass, 13
     clips from Sep 28 to Oct 11. Xander watched each one and assigned them.
     Several are the same live-music lineup (Pat on percussion with Rich and
     Joe Cip.), so the captions carry what each clip actually shows. --- */
  { id: '7690696825270963469', caption: 'What the right lighting does to a room.', views: '2979', people: [], services: ['weddings'] },
  { id: '7691136837280091405', caption: 'Pat on live percussion, and the floor went up.', views: '1183', people: ['pat', 'richie', 'joe-cip'], services: ['percussionist', 'weddings'] },
  { id: '7691489099076717837', caption: 'Mike N. running a reception entrance.', views: '3243', people: ['mike-n'], services: [] },
  { id: '7691810196493978893', caption: 'A first dance on a cloud, with sparklers.', views: '689', people: [], services: ['dancing-on-cloud', 'cold-sparklers', 'weddings'] },
  { id: '7692140704289541390', caption: 'Dom keeping the floor full all night.', views: '907', people: ['dominick'], services: [] },
  { id: '7692465753743691022', caption: 'Sax and live percussion layered over the set.', views: '1044', people: ['pat', 'richie', 'joe-cip', 'curtis'], services: ['percussionist', 'saxophonist', 'weddings'] },
  { id: '7692834943772282126', caption: 'The song the whole room sings, every time.', views: '876', people: ['leo'], services: ['weddings'] },
  { id: '7693234516789366030', caption: 'Leo on the mic for the entrance.', views: '1124', people: ['leo'], services: [] },
  { id: '7693729799893683469', caption: 'Hitting every note.', views: '1269', people: [], services: ['weddings'] },
  { id: '7694000109209636110', caption: 'The kind of reception you keep replaying.', views: '1055', people: ['pat', 'richie', 'joe-cip'], services: ['percussionist', 'weddings'] },
  { id: '7694449733930208526', caption: 'A ten out of ten night, start to finish.', views: '4281', people: ['pat', 'richie', 'joe-cip'], services: ['percussionist', 'weddings'], pinned: ['joe-cip'] },
  { id: '7695059815692815629', caption: 'Clean mixes from Dom.', views: '522', people: ['dominick'], services: [] },
  { id: '7695552203465035022', caption: 'Curtis on the sax.', views: '356', people: ['curtis'], services: [] },
  /* --- Sixth pass 2026-10-27: everything posted since the fifth pass, 11 clips
     from Oct 12 to Oct 26. Xander watched each one and assigned them. "Mike L"
     in his notes is the roster's `mike`, the only MC Mike who isn't Mike N.
     Curtis shows up on five of these; where Xander named him without also
     asking for the sax service, he's tagged as a person only. Sources were all
     native 9:16, so the posters are straight resizes with no crop. --- */
  { id: '7699268832589876494', caption: 'Mike setting the stage for the newlyweds.', views: '7027', people: ['mike'], services: ['weddings'], pinned: ['mike'] },
  { id: '7696668379653967118', caption: 'Mr. Brightside, never a miss.', views: '2714', people: [], services: ['weddings'] },
  { id: '7695905838518619406', caption: 'Leo on the mic, Curtis on the sax.', views: '1867', people: ['leo', 'curtis'], services: ['weddings'] },
  { id: '7699617600455707918', caption: 'Mike leading the cheers, Curtis on the sax.', views: '1478', people: ['mike', 'curtis'], services: [] },
  { id: '7701098124122574093', caption: 'Lifting the bride and groom clean off the floor.', views: '1127', people: [], services: ['weddings'] },
  { id: '7698767062218378510', caption: 'Curtis on the sax, and the whole room felt it.', views: '854', people: ['curtis'], services: ['weddings'] },
  { id: '7696254258953456910', caption: 'Dom on the decks, and the energy never dropped.', views: '841', people: ['dominick'], services: [] },
  { id: '7700014417408183565', caption: 'Curtis on the sax for I Wanna Dance With Somebody.', views: '695', people: ['curtis'], services: ['saxophonist', 'weddings'] },
  { id: '7697398305357057293', caption: 'Joe Cip. on the mic for a slow one.', views: '633', people: ['joe-cip'], services: [] },
  { id: '7698099159483649294', caption: 'Shout, and it lands every time.', views: '1012', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7700345862802705677', caption: 'Another wedding, start to finish.', views: '965', people: [], services: [], shelved: 'Xander passed on it' },
  /* --- Seventh pass 2026-11-02: five clips from Oct 27 to Nov 1. The captions
     on the account now carry the venue and the MC, so these needed almost no
     guessing; "MC Joe C" was the one ambiguity and Xander confirmed Joe Cip.
     The Lego guestbook clip is a guest's idea rather than our work, so it is
     shelved despite doing 6,291. --- */
  { id: '7701495803122076941', caption: "The bride walked in and couldn't find her husband.", views: '26.7K', people: ['mike'], services: [] },
  { id: '7702880360287292686', caption: 'Joe Cip. counts it down and the room lets go.', views: '1429', people: ['joe-cip'], services: [] },
  { id: '7701840486775983373', caption: 'A full night at the Watermill, first entrance to last song.', views: '589', people: [], services: ['weddings'] },
  { id: '7703316830697360654', caption: 'PJ on the mic, and the foam sticks turned it into a concert.', views: '498', people: ['pj'], services: [] },
  { id: '7702255036939717902', caption: 'A wedding guestbook built out of Lego, one mini-fig per guest.', views: '6291', people: [], services: [], shelved: 'Xander passed on it' },
  /* --- Eighth pass 2026-11-16: thirteen clips from Nov 2 to Nov 15. Captions on
     the account name the crew; "MC Jo..." on the Vanderbilt entrance was cut off
     and Xander confirmed Joe Cip. Three passed on. --- */
  { id: '7708565725291547917', caption: 'PJ on the mic and a sea of glow sticks, with the bride in the middle of it.', views: '574', people: ['pj'], services: [] },
  { id: '7708121592517135630', caption: 'A night at Gatsby on the Ocean, Jones Beach.', views: '321', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7707809295986871566', caption: 'Curtis on the sax over a little John Summit.', views: '789', people: ['curtis'], services: [] },
  { id: '7707454417108258062', caption: 'Joe Cip. asks the room what song, and every hand goes up.', views: '1044', people: ['joe-cip'], services: [] },
  { id: '7707064062890233102', caption: 'The couple to "Unwritten" at Sunken Meadow.', views: '7716', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7706728007670566158', caption: 'Konstantine goes from hip-hop to reggaeton without losing the floor.', views: '1166', people: ['konstantine'], services: [] },
  { id: '7706381207461825806', caption: 'A bride living her pop star moment.', views: '1440', people: [], services: ['weddings'] },
  { id: '7705960734596943117', caption: 'Konstantine on the late-night set: glow sticks, the girls up on the stage, a dance circle.', views: '1039', people: ['konstantine'], services: ['weddings'] },
  { id: '7705461545660058894', caption: 'Matching suits, a big entrance, and the bridesmaids answering back.', views: '3379', people: ['joe-cip'], services: ['weddings'] },
  { id: '7704848826489769230', caption: 'Curtis takes the sax into the crowd while Mike gets the hands up.', views: '665', people: ['curtis', 'mike'], services: [] },
  { id: '7704468506892422413', caption: 'Mike N. builds up the wedding party, then the newlyweds walk out.', views: '12.5K', people: ['mike-n'], services: [] },
  { id: '7704094381057248525', caption: 'Rich lines it up and the whole floor takes off.', views: '1611', people: ['richie'], services: [] },
  { id: '7703715702607219982', caption: 'A bride and her dad with a dance they practiced in secret.', views: '3555', people: [], services: [], shelved: 'Xander passed on it' },
  /* --- Ninth pass 2026-11-23: six clips from Nov 16 to Nov 22. Every caption
     named the venue; the Crest Hollow entrance named no crew and Xander placed
     it with Mike L. --- */
  { id: '7711032603414990094', caption: 'Joe Cip. gets a cheeky stanky leg going on the dance floor.', views: '586', people: ['joe-cip'], services: [] },
  { id: '7710682237913615629', caption: 'The bride and groom turned their wedding into a club.', views: '823', people: [], services: ['weddings'] },
  { id: '7710040671079435533', caption: 'Anderson takes Keyshia Cole\'s "Love" into Justin Bieber\'s "Baby."', views: '1600', people: ['anderson'], services: [] },
  { id: '7709657070500384014', caption: 'Joe Cip. takes the mic into the crowd and everyone gets a turn.', views: '1358', people: ['joe-cip'], services: [] },
  { id: '7709331643395345678', caption: 'Anderson goes from "Somebody That I Used to Know" into Drake\'s "Nokia."', views: '1078', people: ['anderson'], services: [] },
  { id: '7708936928913149197', caption: 'Mr. and Mrs. for the first time, at Crest Hollow.', views: '3883', people: ['mike'], services: ['weddings'] },
  /* --- Tenth pass 2026-11-30: six clips from Nov 24 to Nov 29. Placed by
     Xander. --- */
  { id: '7713664954909429006', caption: 'Joe Cip. brings the newlyweds in at the Waterview, Port Jefferson.', views: '720', people: ['joe-cip'], services: ['weddings'] },
  { id: '7713032616827538701', caption: 'Anderson on the decks at Land\'s End, Sayville, and the crowd can\'t get enough.', views: '1270', people: ['anderson'], services: [] },
  { id: '7712668379194101005', caption: 'Leo brings the couple in to a room full of light-up sticks at the Lannin.', views: '804', people: ['leo'], services: ['weddings'] },
  { id: '7712225800153500942', caption: 'PJ gets the tent going, then the bridal party walks in with signs and cutouts.', views: '1542', people: ['pj'], services: ['weddings'] },
  { id: '7711929085806562573', caption: 'Anderson turns a classic into a banger.', views: '4471', people: ['anderson'], services: ['weddings'] },
  { id: '7711579685846600973', caption: 'Spin the bottle at the Waterview, and the whole floor cheers.', views: '1158', people: [], services: ['weddings'] },
  /* --- Eleventh pass 2026-12-07: seven clips from Dec 1 to Dec 6. Placed by
     Xander. --- */
  { id: '7716216590026460430', caption: 'ABBA comes on and the bride takes over, all the way up to the booth with Leo, at the Waterview.', views: '751', people: ['leo'], services: [] },
  { id: '7715959728618097933', caption: 'Joe Cip. hits the floor with the mic for ABBA, and the whole Watermill picks it up.', views: '709', people: ['joe-cip'], services: [] },
  { id: '7715628764742438157', caption: 'Every wedding needs friends like these, at Giorgio\'s in Baiting Hollow.', views: '1164', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7715237043550326046', caption: 'Limbo at Giorgio\'s: the bride, the groom, then Mike goes under.', views: '739', people: ['mike'], services: [] },
  { id: '7714909964950572318', caption: 'Dominick and Joe Cip. get everyone up and dancing at Meadowlark, Cutchogue.', views: '1209', people: ['joe-cip', 'dominick'], services: [] },
  { id: '7714525814888500493', caption: 'The bride wanted club music at her wedding, so we brought the club to the Waterview.', views: '576', people: [], services: ['weddings'] },
  { id: '7714194494995893517', caption: 'One of the most energetic crowds of the year, with Joe Cip. at the Vanderbilt Museum.', views: '708', people: ['joe-cip'], services: [] },
  /* --- Twelfth pass 2026-12-21: ten clips from Dec 7 to Dec 20. Placed by
     Xander. --- */
  { id: '7721500898018725133', caption: 'Their first dance under the tent as the sun went down at Meadowlark, Cutchogue.', views: '511', people: [], services: ['weddings'] },
  { id: '7721064321312230669', caption: 'Another night of memories at Land\'s End, Sayville, with Joe Cip. on the mic.', views: '2815', people: [], services: [], shelved: 'Xander passed on it' },
  { id: '7720405584813591821', caption: 'Mike brings the bride and groom in from the balcony above the whole room at Fox Hollow, Woodbury.', views: '2982', people: ['mike'], services: ['weddings'] },
  { id: '7719258206110862605', caption: 'Swag Surfin\' came on right before dinner at Giorgio\'s, and Anderson had the whole floor surfing instead of sitting down.', views: '9224', people: ['anderson'], services: [] },
  { id: '7718965753428577549', caption: 'It\'s not a wedding until Mr. Brightside plays, with Rich on the decks at the Watermill.', views: '4961', people: ['richie'], services: [] },
  { id: '7718524266416803086', caption: 'Every generation knows the words to this one, with Joe Cip. at Meadowlark, Cutchogue.', views: '2053', people: ['joe-cip'], services: [] },
  { id: '7718184383479303437', caption: 'Leo brings the couple in and the whole Watermill is on its feet from the first second.', views: '4214', people: ['leo'], services: ['weddings'] },
  { id: '7717823999987715342', caption: 'The brand new Mr. and Mrs. make their entrance with Leo at the Waterview, Port Jefferson.', views: '1182', people: ['leo'], services: ['weddings'] },
  { id: '7717476246917106958', caption: 'Joe Cip. kicks it off on the mic and the whole tent hits the floor at Meadowlark.', views: '865', people: ['joe-cip'], services: [] },
  { id: '7716707603698470175', caption: 'Anderson keeps the energy going at the Watermill, Smithtown.', views: '1172', people: ['anderson'], services: [] },
];
