// ════════════════════════════════════════════════════════════
// TASTE PROFILE — derived from Instagram following.json (999 accounts)
// + feed screenshots. Edit freely: app.js reads window.TASTE.
//
// Method: each followed account was classified into an aesthetic pillar
// (hand-assigned where the handle is ambiguous, keyword rules otherwise).
// 43 celebrity / entertainment accounts and ~380 personal / friend accounts
// were excluded. Weight = share of followed creators, with the 250 most
// recent follows counted twice (taste drift: recent follows lean harder
// into interiors, retro tech, objects and flea markets).
// ════════════════════════════════════════════════════════════
window.TASTE = {
  generated: '2026-12-06',

  // Prior weight per pillar (sums to 1). Drives which sources are fetched
  // more often and gives a head start in ranking before you vote.
  pillars: {
    interiors:    { w: 0.20, short: 'mid-century rooms', label: 'mid-century & 70s interiors',
      note: 'ochre.home, retrouvius, the_60s_interior, 70sarchives, apartamento, squareroomsmag, my_retro_lamps, flea + antique markets' },
    illustration: { w: 0.17, short: 'illustration', label: 'illustration & quiet comics',
      note: 'quentinblake, davidshrigley, jamesjeanart, poorlydrawnlines, eastendpress, womenofillustration, kellianderson' },
    film_photo:   { w: 0.12, short: 'film photography', label: 'film & street photography',
      note: 'magnumphotos, martinparrstudio, saulleiterpage, williamklein_estate, lomography, ricoh gr, accidentallywesanderson' },
    retro_tech:   { w: 0.12, short: 'retro tech', label: 'retro tech & handhelds',
      note: 'teenageengineering, retrobraun, gameboygarage, retrogamecorps, technostalgism, digicams, crt + ps1 mods' },
    objects:      { w: 0.10, short: 'small objects', label: 'objects, toys & small things',
      note: 'legobuilds, nanoscape, yuchenrui_automata, strangecattoys, birdhandtoys, papercollective, pocketprint.club' },
    retro_scifi:  { w: 0.07, short: 'retro sci-fi', label: 'retro sci-fi & pulp ephemera',
      note: 'retroscifiart, vintage_scifiart, terriblyawesomecovers, 70sdinnerparty, obscurestvinyl, superwrongmagazine' },
    cats_whimsy:  { w: 0.06, short: 'cats & whimsy', label: 'cats & gentle whimsy',
      note: 'catsofyore, cats.in.cinema, catsanddogsinthewindow, atchoumthecat, raccoons, seals' },
    graphic:      { w: 0.06, short: 'print ephemera', label: 'graphic design & print ephemera',
      note: 'vignelli, book covers, swiss + japanese print, ads, labels, matchboxes' },
    cinema:       { w: 0.05, short: 'cinema stills', label: 'cinema stills',
      note: 'criterioncollection, a24, japanesefilmclub, asiancinemaarchive, homeof.cinema' },
    architecture: { w: 0.05, short: 'brutalism & modernism', label: 'modernist & brutalist architecture',
      note: 'modernistperambulations, robertrhodesarchitecture, archcollective.uk, socialist modernism' },
  },

  // Recurring visual themes (from screenshots + follows) — for the about panel.
  themes: ['warm 1960s–80s colour', 'teak, chrome, leather, tile', 'flea-market finds',
    'objects on plain backgrounds', 'grain over sharpness', 'hand-drawn over digital',
    'Japan / Singapore nostalgia', 'London streets & markets'],
  eras: ['1950s atomic', '1960s–70s space age', '1980s corporate high-tech', 'Y2K handhelds & digicams'],

  // Words that nudge an image toward a pillar when they appear in its tags/caption.
  lexicon: {
    interiors: ['interior','interiors','living room','livingroom','apartment','home','house','room','sofa','couch','chair','armchair','lamp','lighting','furniture','mid century','midcentury','mid-century','mcm','eames','saarinen','panton','danish','scandinavian','teak','rosewood','1960s','1970s','60s','70s','conversation pit','space age','de sede','rug','shelf','kitchen','bedroom','decor','vintage home','tile','terrazzo','atomic','retro interior'],
    illustration: ['illustration','illustrator','drawing','ink','pencil','watercolour','watercolor','gouache','comic','comics','cartoon','picture book','childrens book','screenprint','risograph','riso','linocut','print','sketch','surreal','surrealism','painting','collage'],
    film_photo: ['film','35mm','120','analog','analogue','kodak','portra','fuji','fujifilm','ilford','street photography','photography','black and white','leica','ricoh','holga','lomography','polaroid','instant','kodachrome','old photo','vintage photo','1950s','candid'],
    retro_tech: ['game boy','gameboy','nintendo','sega','playstation','ps1','console','handheld','arcade','pixel','computer','macintosh','apple','ipod','walkman','sony','braun','teenage engineering','synth','synthesizer','radio','cassette','tape','crt','television','tv','calculator','camera','gadget','electronics','keyboard','retro gaming','80s','1980s','y2k','digicam'],
    objects: ['object','objects','toy','toys','lego','miniature','diorama','figure','vinyl toy','collectible','automata','model','ceramic','ceramics','glass','product design','industrial design','packaging','stationery','paper','sottsass','memphis','clock','watch','vase','bowl','things organized neatly','flat lay'],
    retro_scifi: ['sci-fi','scifi','science fiction','space','spaceship','spacecraft','retrofuture','retrofuturism','futurism','syd mead','chris foss','pulp','paperback','book cover','cover art','robot','astronaut','planet','mars','alien','1970s sci-fi','space art'],
    cats_whimsy: ['cat','cats','kitten','kitty','tabby','tuxedo','dog','puppy','fox','raccoon','otter','seal','owl','animal','animals','bird'],
    graphic: ['typography','graphic design','poster','posters','ephemera','label','matchbox','advertising','advert','ad','vintage ad','swiss','logo','book design','japanese design','packaging design','vignelli','massimo vignelli','bauhaus','catalogue','brochure','manual','signage'],
    cinema: ['film still','film stills','cinema','criterion','a24','movie','kubrick','tarkovsky','wong kar-wai','wes anderson','ozu','kurosawa','director','cinematography','screenshot'],
    architecture: ['architecture','brutalism','brutalist','concrete','modernism','modernist','socialist modernism','building','corbusier','le corbusier','mies','barbican','facade','tower','housing estate','house'],
  },

  // Anything tagged with these is dropped (celebrity culture + NSFW/gore).
  exclude: ['celebrity','celebrities','celeb','actor','actress','hollywood','red carpet','movie star','film star',
    'pop star','rock star','popstar','rapper','singer','kardashian','paparazzi','met gala','oscars','grammys',
    'supermodel','fashion model','famous people','nsfw','nude','nudity','naked','erotic','erotica','sexy',
    'lingerie','topless','porn','gore','dead body','murder','helpless women','pin-up','pinup','bikini'],

  // Names of the celebrity accounts in the follow list — excluded as taste
  // signals, and images tagged with them are filtered out of the feed.
  excludeNames: ['anne hathaway','alyson hannigan','rebecca ferguson','zooey deschanel','melissa rauch','henry cavill',
    'john mayer','eric cantona','patrice evra','the killers','the strokes','my chemical romance','tenacious d',
    'conan','running man','jin','song ji-hyo','g-dragon','taeyang','kristen bell','walton goggins','tim burton',
    'hideo kojima','david attenborough','rl stine','jimi hendrix','bruce lee','marilyn monroe','elvis',
    'audrey hepburn','james dean','the beatles','david bowie','frank sinatra','brigitte bardot'],
};
