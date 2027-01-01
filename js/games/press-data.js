/* The true stories in The Daily Fib. One a line:
   # the picture that goes with the ones below it
   headline with ___ | the missing words | other ways to say it (;) | our own fakes (;) |
   a bit more, shown after | the Wikipedia article it was checked against | what to look for there
   Every fake has to fit the sentence, and none of them can be true. */
(function (root) {
  'use strict';
  const FACTS = `
# animal
In Switzerland, it’s illegal to own just one ___|guinea pig|guinea pigs|cowbell;ski;goldfish bowl;left shoe;garden gnome|They get lonely, so the law says they need company.|Guinea pig|Switzerland
Scotland’s national animal is the ___|unicorn||angry goose;haggis hound;red squirrel;Loch Ness monster;highland cow|It’s been a royal symbol there for hundreds of years.|Unicorn|Scotland
A group of flamingos is called a ___|flamboyance|stand;colony;regiment|pinkness;wobble;limbo;blush;cocktail|They can gather by the thousands, so it fits.|List of animal names|flamboyance
Wombat droppings come out shaped like ___|cubes|cube;dice;squares;blocks|hearts;tiny bananas;corkscrews;commas;pancakes|Flat sides stop them rolling away, which helps mark territory.|Wombat|cub(e|ic)
An octopus has three ___|hearts||brains in its beak;tongues;stomachs;noses;bedtimes|Two for the gills and one for everything else.|Octopus|three hearts
Male ring-tailed lemurs settle arguments with a ___ fight|stink|smell;stinky;scent|dance;pillow;staring;slap;tickle|They rub scent on their tails and wave them at each other.|Ring-tailed lemur|stink
A horned lizard can scare off enemies by shooting blood from its ___|eyes|eye;eyeballs|ears;armpits;tail;belly button;elbows|It can hit a target several feet away.|Horned lizard|blood
One kind of jellyfish can dodge death by turning back into a ___|baby|polyp;kid;child;youngster|fish egg;sea sponge;rock;puddle;shrimp|It’s known as the immortal jellyfish.|Turritopsis dohrnii|immortal
Koalas have ___ that look almost exactly like ours|fingerprints|finger prints;prints|belly buttons;eyebrows;kneecaps;baby teeth;armpits|Experts can struggle to tell them apart.|Fingerprint|koala
A woodpecker’s tongue wraps around its ___|skull|brain;head|heart;neck like a scarf;stomach;left wing;beak twice|It’s so long that it needs somewhere to go.|Woodpecker|tongue
A hippo makes its own red ___|sunscreen|sunblock;sun cream|lipstick;ketchup;soap;perfume;mud|The oily stuff protects its skin from the sun and germs.|Hippopotamus|sunscreen
A platypus doesn’t have a ___|stomach||tongue;belly button;heartbeat;skeleton;shadow|Its food goes straight from the throat to the gut.|Platypus|stomach
A male platypus can poison you with its ___|ankles|ankle;spurs;spur;heels;back legs;feet|bill;burps;tail;tears;eyelashes|It has a sharp spur on each back leg.|Platypus|spur
Sloths climb down from their tree about once a week to ___|poop|go to the bathroom;pee;use the bathroom|sunbathe;sneeze;vote;stretch;make friends|It’s the most dangerous part of their week.|Sloth|defecat
An axolotl can regrow parts of its ___|brain|brains;legs;leg;tail;heart;limbs;limb;arms;arm;body;spine;feet;foot|personality;shell;lunch;eyebrows;wings|Legs, tail and heart tissue too.|Axolotl|brain
A pistol shrimp knocks out its lunch with a ___|bubble|bubbles|headbutt;tiny rock;karate kick;burp;wink|Its claw snaps so fast that the bubble goes off like a gunshot.|Alpheidae|bubble
Adélie penguins steal ___ from their neighbors|rocks|stones;pebbles;rock;stone|babies;scarves;ice cubes;boyfriends;fish sticks|Rocks make the best nests, so everyone wants them.|Adélie penguin|(stone|rock|pebble)
Norway’s royal guard once knighted a ___|penguin||moose;snowman;tuba;sled dog;reindeer|Sir Nils Olav lives at Edinburgh Zoo.|Nils Olav|knight
A town in Alaska had a ___ as its honorary mayor|cat||moose;snowplow;grizzly bear;salmon;ten-year-old|Stubbs held the job for about 20 years.|Stubbs (cat)|mayor
One soldier in the Polish army in World War II was a ___|bear|brown bear|goose;circus clown;pony;scarecrow;twelve-foot man|Wojtek helped carry boxes of ammo.|Wojtek (bear)|soldier
A decorated US Marine sergeant in the Korean War was a ___|horse|mare;pony|parrot;mule;bulldog;goat;pigeon|Sergeant Reckless carried supplies on her own.|Sergeant Reckless|sergeant
In 1932, Australia sent soldiers with machine guns to fight ___, and it didn’t go well|emus|emu;birds|kangaroos;spiders;New Zealand;wombats;a sandstorm|The birds were too fast and kept getting away.|Emu War|machine gun
A railway in South Africa once paid a ___ to work the signals|baboon|monkey|parrot;blindfolded man;ostrich;meerkat;retired pirate|Jack was paid partly in beer and never made a mistake.|Jack (baboon)|signal
In World War II, America tried training ___ to steer missiles|pigeons|birds;pigeon|dolphins;chimps;opera singers;hamsters;bees|They pecked at a picture of the target.|Project Pigeon|missile
The CIA spent millions trying to turn a ___ into a spy|cat|kitten;house cat|squirrel;mailbox;pumpkin;swan;garden hose|Operation Acoustic Kitty was a flop.|Acoustic Kitty|CIA
In 1386, a French town put a ___ on trial for murder|pig|sow;hog|scarecrow;church bell;goose;wheelbarrow;windmill|Animal trials were a real thing in the Middle Ages.|Animal trial|Falaise
# past
In 1986, Cleveland let go 1.5 million ___ at once and caused chaos|balloons|balloon|ladybugs;ping-pong balls;pigeons;frogs;marbles|They came down on roads, a runway and the lake.|Balloonfest '86|balloon
In 1919, a giant wave of ___ crashed through Boston|molasses|syrup;treacle|clam chowder;hot tea;paint;baked beans;soap suds|A huge storage tank burst. It moved at about 35 miles an hour.|Great Molasses Flood|molasses
In 1814, part of London was flooded with ___|beer|ale;porter|gravy;hot tea;ink;vinegar;milk|A giant vat burst at a brewery.|London Beer Flood|vat
In 1518, crowds of people in Strasbourg couldn’t stop ___|dancing|dance|laughing;sneezing;barking;juggling;whistling|It went on for weeks, and nobody’s sure why.|Dancing plague of 1518|danc
# food
Pepsi once got a fleet of old Soviet ___ in exchange for soda|submarines|warships;ships;subs;boats|tractors;tanks;trains;space suits;ice cream trucks|The deal was in 1989. The ships were sold for scrap.|PepsiCo|submarine
7 Up used to have ___ in it|lithium||real pepper;seven kinds of fish;caffeine from beetles;vinegar;gold flakes|It’s a mood medicine. Not anymore, though.|7 Up|lithium
Bananas are officially ___|berries|a berry;berry|nuts;a kind of grass seed;roots;melons;flowers|Strawberries, weirdly, are not.|Banana|berr
Peanuts aren’t nuts. They’re closer to ___|beans|peas;legumes;lentils;bean|potatoes;acorns;mushrooms;corn;pine cones|They even grow underground.|Peanut|legume
The man who invented the Pringles can is buried in ___|a Pringles can|pringles can;pringles;a can of pringles|a potato field;a giant salt shaker;his garage;a silver tube;a bag of chips|Some of his ashes are, anyway. His kids stopped at a store on the way.|Fredric Baur|ashes
# invent
When the man behind the modern Frisbee died, he was made into ___|Frisbees|a frisbee;frisbee|a bird feeder;golf balls;a wind chime;fireworks;a trophy|His ashes were molded into a set of discs.|Ed Headrick|ashes
Play-Doh was first sold for cleaning ___|wallpaper|walls;wall paper|ears;piano keys;horses;teeth;windows|It rolled the soot off. Then kids got hold of it.|Play-Doh|wallpaper
Bubble Wrap was first meant to be ___|wallpaper|wall paper;textured wallpaper|a raincoat;a swimming float;a mattress;a toy;a shower curtain|Nobody wanted bubbly walls.|Bubble wrap|wallpaper
The Super Soaker was invented by a ___ engineer|NASA|rocket;space;nuclear;aerospace|plumbing;toilet;fire truck;submarine;sprinkler|Lonnie Johnson was working on a new kind of cooling pump.|Super Soaker|NASA
The Slinky was invented by a man working on parts for ___|ships|ship;boats;battleships;navy ships|mattresses;pianos;elevators;clocks;pogo sticks|He knocked a spring off a shelf and it walked away.|Slinky|naval
The microwave oven was invented after a ___ melted in a man’s pocket|candy bar|chocolate bar;chocolate;candy;peanut bar|crayon;candle;pair of glasses;stick of butter;toy soldier|He was standing next to a radar machine.|Percy Spencer|melt
The Popsicle was invented by accident by ___|a kid|a child;an 11-year-old;a boy;11 year old;kid;child|a mailman;a polar explorer;a dentist;a sleepy chef;a snowman builder|He left his drink outside overnight with a stick in it.|Popsicle (brand)|11
Nintendo started out in 1889 making ___|playing cards|cards;card games|umbrellas;soy sauce;wooden swords;kites;slippers|Video games came almost a century later.|Nintendo|playing cards
Before phones and TVs, Samsung sold ___|dried fish|fish;noodles;groceries;food|umbrellas;bicycles;pianos;hats;candles|It started as a small trading company in 1938.|Samsung|(fish|noodle)
Before sports cars, Lamborghini made ___|tractors|tractor|lawn chairs;espresso machines;bicycles;roller skates;boots|The story goes that a row with Ferrari got him into cars.|Ferruccio Lamborghini|tractor
Lego makes more ___ than any other company|tires|tyres;wheels;tire|plastic hair;doors;swords;tiny hats;windows|Hundreds of millions a year. They’re just very small.|Lego|t[iy]re
The first cotton candy machine was co-invented by a ___|dentist||beekeeper;hairdresser;firefighter;cloud scientist;sheep farmer|Talk about drumming up business.|Cotton candy|dentist
Before alarm clocks, some British workers were woken up by someone shooting ___ at their window|peas|dried peas;pea|cannonballs;grapes;water;buttons;arrows|They were called knocker-uppers.|Knocker-up|pea
The first thing ever sold by scanning a barcode was a pack of ___|gum|chewing gum;juicy fruit;wrigleys gum|batteries;hot dogs;playing cards;diapers;bacon|It was in Ohio in 1974.|Barcode|gum
The first thing sold on eBay was a broken ___|laser pointer|laser|accordion;toaster;umbrella;snow globe;tennis racket|The buyer collected broken ones.|EBay|laser
The first webcam was set up to watch a ___|coffee pot|coffee maker;coffee;coffeepot;coffee machine|parking space;hamster;vending machine;sleeping guard;pot plant|It saved people a walk to an empty pot.|Trojan Room coffee pot|coffee
In 1947, engineers found a real ___ stuck inside their computer|moth|bug|sandwich;mouse;love letter;hairpin;sock|They taped it into the logbook as an “actual bug.”|Grace Hopper|moth
# space
The first passengers in a hot air balloon basket were a sheep, a rooster and a ___|duck||baker;pig;very brave monk;cat;goose in a hat|It was in France in 1783, and they all landed safely.|Montgolfier brothers|duck
The first animals sent into space were ___|fruit flies|flies;fruitflies|goldfish;mice;pigeons;snails;hamsters|They flew in 1947, and came back alive.|Animals in space|1947
On the Moon in 1971, Alan Shepard played ___|golf||the banjo;tennis;hopscotch;catch with himself;chess|He joked that the ball went for miles and miles.|Alan Shepard|golf
In 1965, an astronaut got in trouble for sneaking a ___ into space|sandwich|corned beef sandwich;corned beef|harmonica;kitten;cigar;love letter;slingshot|It was corned beef, and the crumbs went everywhere.|John Young (astronaut)|sandwich
There’s a giant cloud in space with tons of ___ in it|alcohol|booze;ethanol|soap;vinegar;salt;glitter;hot chocolate powder|It’s called Sagittarius B2. Don’t drink it.|Sagittarius B2|alcohol
The man who found Uranus wanted to name it after a king called ___|George|king george;george iii|Kevin;Henry;Bartholomew;Norman;Louis|He called it George’s Star. It didn’t catch on.|Uranus|George
# sport
You used to be able to win an Olympic medal for ___|painting|art;poetry;music;sculpture;architecture;literature;writing|baking;chess;ballroom dancing;juggling;gardening|There were medals for music and poetry too, up to 1948.|Art competitions at the Summer Olympics|painting
Until 1920, the Olympics had ___|tug of war|tug-of-war;tug o war|sack races;arm wrestling;musical chairs;pie eating;thumb wars|Great Britain won gold with a team of policemen.|Tug of war at the Summer Olympics|1920
In the 1904 Olympics, the first marathon runner to finish was thrown out for riding in a ___|car|automobile|wheelbarrow;hot air balloon;milk cart;canoe;baby carriage|He said it was a joke.|Fred Lorz|(car|automobile)
A Japanese runner finished his 1912 Olympic marathon 54 ___ later|years|year|hours;days;weeks;blisters;sandwiches|He’d stopped for a drink and gone home. They invited him back in 1967.|Shizo Kanakuri|54 years
Golf balls used to be stuffed with ___|feathers|feather;goose feathers|sawdust;cat hair;sand;oatmeal;old socks|It took about a hatful for one ball.|Golf ball|feather
The first basketball hoops were ___|peach baskets|baskets;fruit baskets;peach basket|barrels;fishing nets;hula hoops;laundry bins;old hats|Somebody had to climb up to get the ball back.|Basketball|peach
# past
Before rubber erasers, people rubbed out pencil with ___|bread|breadcrumbs;bread crumbs|cheese;a cat’s tail;soap;spit;old socks|You can still do it. Just take the crust off.|Eraser|bread
In ancient Egypt, people shaved their ___ when the family cat died|eyebrows|eyebrow|legs;toes;beards;other cats;chests|That’s what the Greek writer Herodotus said, anyway.|Cat|eyebrow
Before he was president, Abraham Lincoln was known as a great ___|wrestler|wrestling|tap dancer;swimmer;ventriloquist;pie eater;yodeler|He won a famous match against the leader of a local gang.|Abraham Lincoln|wrestl
President Coolidge kept a pet ___ at the White House|raccoon|racoon|skunk;penguin;ostrich;turtle named Congress;hedgehog|Rebecca was sent to be Thanksgiving dinner. They kept her instead.|Rebecca (raccoon)|Coolidge
Theodore Roosevelt’s sons took a ___ up in the White House elevator|pony|horse|cow;canoe;cannon;tiger;trampoline|It was to cheer up their sick brother.|Quentin Roosevelt|pony
President John Quincy Adams liked to swim in the Potomac ___|naked|nude;in the nude;with no clothes on;without clothes|backwards;in a top hat;at midnight;with his goat;holding a candle|Most mornings, before work.|Skinny dipping|Adams
President Andrew Jackson was given a ___ that weighed over half a ton|cheese|cheese wheel;wheel of cheese|chocolate cake;pumpkin;sausage;turkey;jug of cider|He let the public come in and finish it off.|Big Block of Cheese Day|Jackson
The astronomer Tycho Brahe had a pet ___ that died after drinking too much beer|elk|moose|bear;peacock;goat;parrot;walrus|It fell down some stairs.|Tycho Brahe|beer
After losing a sword fight, the astronomer Tycho Brahe wore a fake ___|nose||ear;thumb;beard;chin;leg|The fight was over who was better at math.|Tycho Brahe|nose
Dogs weren’t allowed at his college, so the poet Lord Byron kept a ___|bear|tame bear|wolf in a wig;donkey;swan;large hen;cow|There was no rule against bears.|Lord Byron|bear
# fame
Salvador Dalí designed the logo for a brand of ___|lollipops|lollipop;candy;suckers;sweets|mustache wax;toothpaste;clocks;canned lobster;socks|It’s Chupa Chups, and they still use it.|Chupa Chups|Dal
Mystery writer Agatha Christie was one of the first British people to go ___|surfing|surfing standing up;surf|skateboarding;sushi;karate;bubble gum;bungee jumping|She learned to do it standing up in Hawaii in the 1920s.|Agatha Christie|surf
Before Charlie and the Chocolate Factory, Roald Dahl was a ___|spy|pilot;fighter pilot;secret agent;intelligence officer|candy thief;hairdresser;lion tamer;butcher;dentist|He was a fighter pilot too.|Roald Dahl|intelligence
Before she was a famous TV chef, Julia Child helped make ___ repellent|shark||mosquito;bear;husband;pigeon;ghost|It was for the US Navy in World War II.|Julia Child|shark
Mickey Mouse was nearly called ___ Mouse|Mortimer||Maurice;Melvin;Milton;Monty;Marvin|Walt Disney’s wife is said to have talked him out of it.|Mickey Mouse|Mortimer
When Goofy first showed up, he was called ___|Dippy Dawg|dippy dog;dippy;dippy the goof|Droopy Drawers;Gus Gooberton;Lanky Hank;Floppy Joe;Barky Mark|That was in 1932.|Goofy|Dippy
In Donkey Kong, Mario was called ___|Jumpman|jump man;mr video;mr. video|Plumbo;Super Steve;Ladder Lad;Captain Hop;Luigi|He was a carpenter back then, too.|Mario|Jumpman
Before it was Google, it was called ___|BackRub|back rub|Lookipedia;Findle;AskBob;WebFerret;Snoopster|It checked the “back links” pointing to a page.|History of Google|BackRub
Shaggy from Scooby-Doo is really named ___|Norville|norville rogers|Sheldon;Bartholomew;Clarence;Eugene;Melvin|Norville Rogers, to be exact.|Shaggy Rogers|Norville
Cap’n Crunch’s first name is ___|Horatio||Reginald;Barnaby;Cornelius;Archibald;Skip|Horatio Magellan Crunch. He’s very fancy.|Cap'n Crunch|Horatio
Barbie’s last name is ___|Roberts||Dreamhouse;Malibu;Carson;Sparks;Mattel|Her full name is Barbara Millicent Roberts.|Barbie|Roberts
The Michelin Man’s real name is ___|Bibendum||Tyrone;Monsieur Puff;Gaston;Radial Ray;Marcel|It comes from a Latin line about drinking.|Michelin Man|Bibendum
The old Twitter bird had a name. It was ___|Larry|larry bird|Tweetie;Jack;Birdie Sanders;Chip;Wendell|After the basketball player Larry Bird.|Twitter|Larry
During World War II, Oscar statues were made of ___|plaster|painted plaster|chocolate;tin cans;wood;soap;old bullets|Metal was needed for the war. Winners could swap them later.|Academy Awards|plaster
# place
In 1949, Big Ben ran slow because of ___ sitting on the hand|birds|starlings;a bird;pigeons|a window cleaner;snowballs;bats;a lost kite;squirrels|A whole flock of starlings slowed it by over four minutes.|Big Ben|starling
There’s a village in Norway called ___|Hell||Brrr;Nope;Sandwich;Trollbutt;Yesterday|And yes, it freezes over.|Hell, Norway|village
The village of Dull in Scotland is paired with a town in Oregon called ___|Boring||Bland;Sleepy;Beige;Meh;Quiet|A town in Australia called Bland joined in later.|Boring, Oregon|Dull
A city in New Mexico renamed itself after a ___|game show|radio show;quiz show;tv show;radio quiz show|cactus;brand of salsa;wrestler;horse;cheeseburger|It’s been Truth or Consequences since 1950.|Truth or Consequences, New Mexico|show
The town of Monowi, Nebraska has a population of ___|one|1;one person|four cows;zero;twelve;two brothers who don’t talk;seven|She’s the mayor, the librarian and the bartender.|Monowi, Nebraska|population
Canada keeps a giant emergency supply of ___|maple syrup|syrup|hockey sticks;bacon;moose food;snow;mittens|Thieves once stole millions of dollars’ worth.|Global Strategic Maple Syrup Reserve|reserve
Canada and Denmark fought a friendly “war” over an island by leaving each other ___|whiskey|whisky;alcohol;liquor;booze;schnapps;bottles of whiskey;bottles|angry snowmen;cheese;rude postcards;hockey pucks;socks|They split the island in half in 2022.|Whisky War|(whisky|whiskey)
Bhutan keeps track of its Gross National ___|Happiness|happiness index|Naps;Cheese;Yaks;Politeness;Snacks|The king said it mattered more than money.|Gross National Happiness|happiness
Costa Rica hasn’t had an ___ since 1948|army|military;armed forces|earthquake;election;umbrella shop;eclipse;official language|It spent the money on schools instead.|Costa Rica|army
Saudi Arabia doesn’t have a single ___|river|rivers;permanent river|mountain;roundabout;frog;bridge;beach|It’s one of the biggest countries without one.|Saudi Arabia|river
# sport
At Finland’s wife-carrying championship, the prize is the wife’s weight in ___|beer||cheese;gold;potatoes;reindeer sausage;wool|Suddenly it’s a tricky decision.|Wife-carrying|beer
Every year in England, people throw themselves down a steep hill chasing a ___|cheese|wheel of cheese;cheese wheel;roll of cheese|pig;barrel;runaway wheelchair;hat;turnip|Cooper’s Hill. Bring a helmet.|Cooper's Hill Cheese-Rolling and Wake|cheese
Finland hosts the world championship of ___|air guitar|playing air guitar;wife carrying;wife-carrying;mobile phone throwing;swamp soccer|snowball juggling;silent staring;reindeer washing;sauna singing;moose calling|The idea is that it helps bring world peace.|Air Guitar World Championships|Oulu
Wales has a world championship in ___ snorkeling|bog|swamp;mud;bog-|bathtub;puddle;gravy;moat;sheep dip|You swim through a muddy trench, and it’s freezing.|Bog snorkelling|bog
England has a world championship in ___ wrestling|toe|toes;foot|nose;shoelace;beard;elbow;sausage|It’s like arm wrestling, but worse.|Toe wrestling|toe
# food
Once a year, a town in Spain has a giant fight with ___|tomatoes|tomato|pillows;custard pies;wet sponges;fish;mashed potatoes|La Tomatina gets through over a hundred tons.|La Tomatina|tomato
A city in Thailand throws a yearly feast for its ___|monkeys|monkey;macaques|elephants;ghosts;taxi drivers;geckos;statues|There are towers of fruit, and terrible table manners.|Lopburi|monkey
Every Christmas, people in Oaxaca, Mexico have a contest carving ___|radishes|radish|soap;turnips;ice cream;coconuts;candles|It’s called the Night of the Radishes.|Night of the Radishes|radish
In Japan, a popular Christmas dinner is ___|KFC|fried chicken;chicken;kentucky fried chicken|spaghetti;pancakes;grilled cheese;hot dogs;tacos|It took off after an ad campaign in the 1970s.|KFC in Japan|Christmas
# place
Every December, a Swedish town builds a giant straw ___, and people keep burning it down|goat||Viking;moose;meatball;Santa;chair|It’s been wrecked dozens of times since 1966.|Gävle goat|goat
At Christmas in Catalonia, kids hit a ___ with sticks until it poops out presents|log|piece of wood;tree log|donkey statue;pillow;snowman;pumpkin;grandpa|It has a painted face and a little blanket.|Tió de Nadal|log
In Ukraine, it’s lucky to decorate the Christmas tree with ___|spider webs|spiderwebs;cobwebs;spiders;spider web;a spider web|socks;garlic;spoons;fish bones;pickles|It comes from an old story about a poor family.|Legend of the Christmas Spider|web
In Iceland, a giant Christmas ___ eats people who didn’t get new clothes|cat||troll;goose;snowman;whale;grandma|At last, a good reason to be happy about socks.|Yule cat|cloth
At a festival in Spain, men dressed as the devil jump over ___|babies|baby;newborns|bulls;bonfires;nuns;paella pans;police cars|It’s meant to bring them good luck.|Baby jumping|bab
At midnight on New Year’s Eve, people in Spain eat 12 ___|grapes|grape|olives;churros;snails;garlic cloves;onions|One for each strike of the clock.|Twelve Grapes|grape
# invent
The smallest bone in your body is in your ___|ear|ears;middle ear|nose;little toe;eyelid;tongue;throat|It’s about the size of a grain of rice.|Stapes|smallest
The dot over a lowercase i is called a ___|tittle||speckle;jot-pip;dinkle;eyelet;crumb|Yes, really.|Tittle|dot
The # sign has a fancy name. It’s an ___|octothorpe|octothorp|ampercross;omnigrid;orthohash;interlox;eightpoint|Nobody’s sure where the name came from.|Number sign|octothorp
The plastic tip on a shoelace is called an ___|aglet||ibbin;eyelet cap;endling;ankle pip;orlet|Now you’ll never forget it.|Aglet|shoelace
There’s a word for the smell of rain: ___|petrichor||drizzlance;pluviette;mudsweet;nimbosity;aquarome|Two scientists came up with it in 1964.|Petrichor|rain
The proper word for a rumbling stomach is ___|borborygmus|borborygmi|gastrogrumble;tummulence;grumbulation;hungerclonk;bellowitis|Say it out loud. It sounds like one.|Stomach rumble|borborygm
# animal
A group of owls is called a ___|parliament||hootenanny;library;night shift;snooze;wisdom committee|They do look like they’re judging you.|Owl|parliament
A group of porcupines is called a ___|prickle||ouch;pincushion;hug;needlework;poke|Perfect.|List of animal names|prickle
A baby puffin is called a ___|puffling||puffet;muffin;pufflet;fluffin;beaklet|In Iceland, kids help lost ones find the sea.|Puffin|puffling
A baby porcupine is called a ___|porcupette||pokelet;quillow;pinlet;spikelet;ouchie|Luckily, they’re born with soft quills.|Porcupine|porcupette
A baby echidna is called a ___|puggle||spudlet;echidlet;nibbin;snufflet;pudge|It hatches from an egg in its mom’s pouch.|Echidna|puggle
Butterflies taste things with their ___|feet|foot;legs|tails;eyes;bellies;eyelashes;ears|They land on a leaf to see if it’s any good.|Butterfly|(feet|tarsi)
A garden snail can have thousands of ___|teeth|tooth|eyes;children by Friday;hearts;legs;freckles|They’re on its tongue, and they’re tiny.|Snail|teeth
Sea cucumbers breathe through their ___|butts|butt;bottom;bottoms;anus;bum;behind|toes;hair;ears;knees;armpits|Some fish live in there, too.|Sea cucumber|anus
Lots of white sandy beaches are partly made of parrotfish ___|poop|poo;droppings;crap;waste|teeth;eggs;dandruff;bones;tears|One big one can make hundreds of pounds of sand a year.|Parrotfish|sand
Crocodiles can’t stick out their ___|tongues|tongue|elbows;bellies;chins;chests;toes|It’s held down by a membrane.|Crocodile|tongue
Baby flamingos aren’t pink. They’re ___|gray|grey;white;gray or white|green;striped;orange;polka-dotted;see-through|The pink comes from their food.|Flamingo|gr[ea]y
Under all that fur, a polar bear’s skin is ___|black|dark|pink;blue;striped;bright red;freckled|And the hairs are see-through.|Polar bear|black
In winter, a reindeer’s eyes turn ___|blue||red;silver;purple;square;orange|It helps them see in the dark months.|Reindeer|blue
Cats can’t taste ___|sweet things|sugar;sweetness;sweet;candy;sweets|cheese;chicken;ice;anything on Tuesdays;fish|They’re missing part of the taste bud for it.|Cat|sweet
Archerfish catch bugs by ___ at them|spitting|spitting water;shooting water;squirting water;squirting|yelling;winking;throwing pebbles;blowing kisses;burping|They can hit one a few feet up in the air.|Archerfish|(spit|shoot|jet)
The oldest animal ever found was a 507-year-old ___|clam|quahog;ocean quahog;shellfish|tortoise;lobster;parrot;eel;goldfish|Scientists found out its age by opening it. Oops.|Ming (clam)|507
Tardigrades, those tiny things that survive anything, are also called moss ___|piglets|piglet;pigs|muffins;ninjas;puppies;grandpas;potatoes|Or water bears.|Tardigrade|moss piglet
Bees have been trained to sniff out ___|bombs|explosives;bomb;drugs|ghosts;lost keys;liars;leaky pipes;buried treasure|They stick out their tongues when they find one.|Hymenoptera training|explosive
In Africa, giant rats are trained to find ___|land mines|landmines;mines;bombs;tuberculosis;explosives|diamonds;elephants;truffles;water;stolen cars|They’re too light to set them off. One even won a medal.|APOPO|(landmine|mine)
In the seahorse world, it’s the dads who ___|give birth|get pregnant;have the babies;are pregnant;carry the babies;have babies|snore;grow manes;lay down the law;do the dishes;sing at night|They can have over a thousand at a time.|Seahorse|pregnan
To impress a girlfriend, a satin bowerbird collects things that are ___|blue||shiny;round;stolen from cats;edible;square|Bottle caps, straws, pegs, anything.|Satin bowerbird|blue
The lyrebird can do a perfect impression of a ___|chainsaw|chain saw;camera;car alarm;camera shutter|cash register at lunch;yodeler;opera singer;Scottish man;tuba|It copies whatever it hears in the forest.|Lyrebird|chainsaw
# food
Caesar salad was invented in ___|Mexico|tijuana|Italy;Greece;Ohio;Portugal;a Roman bath|It’s named after Caesar Cardini, who ran the restaurant.|Caesar salad|Tijuana
Hawaiian pizza was invented in ___|Canada|ontario|Hawaii;Italy;New Jersey;the Philippines;a submarine|By a man from Greece.|Hawaiian pizza|Canad
German chocolate cake is named after ___|a man named German|sam german;samuel german;a guy named german;mr german;german|Germany;a German shepherd;a royal baker;the city of Berlin;a train|Samuel German made the chocolate.|German chocolate cake|Samuel German
Nachos are named after ___|a man called Nacho|nacho;ignacio;a guy named nacho;ignacio anaya;a man named nacho;a guy called nacho|a volcano;a donkey;a dance;a card game;the noise they make|Ignacio Anaya threw them together when the cook was out.|Nachos|Ignacio
A cheese from Sardinia comes with live ___|maggots|worms;insects;larvae;maggot;bugs|snails;yeast that hums;shrimp;ants;eels|You might want to wear glasses. They jump.|Casu martzu|(maggot|larvae)
One of the world’s most expensive coffees is made from beans found in ___|animal poop|poop;civet poop;cat poop;poo;dung;feces|shipwrecks;volcanoes;old pillows;bird nests;caves|A civet eats them first.|Kopi luwak|(feces|faeces|defecat)
The shine on some candy comes from ___|bugs|insects;beetles;bug;an insect|fish scales;shoe polish;hair spray;whale oil;snail slime|It’s called shellac, and it goes on furniture too.|Shellac|bug
A vanilla-like flavoring can come from a beaver’s ___|butt|rear end;bottom;rear;backside;behind;anal glands|teeth;tail;ears;lodge;whiskers|It’s called castoreum. Luckily, it’s hardly ever used.|Castoreum|vanilla
You might not expect it, but Worcestershire sauce has ___ in it|anchovies|fish;fermented fish;anchovy|beetroot;coffee;seaweed;mushy bananas;rust|They sit in vinegar for months.|Worcestershire sauce|anchov
All the colors of Froot Loops taste ___|the same|same;identical;exactly the same|like lemon on Mondays;better in the dark;like soap to cats;of nothing;different to left-handers|Your eyes have been lying to you.|Froot Loops|same
# past
The shortest war in history lasted about 38 ___|minutes|mins;minute|hours;seconds;days;sneezes;weeks|Britain against Zanzibar in 1896. Some say it was 45.|Anglo-Zanzibar War|minutes
In 897, a pope put ___ on trial|a dead pope|a corpse;a dead body;a dead man;the last pope;dead pope;a skeleton|a donkey;his own mother;the moon;a choir;a loaf of bread|They dug him up, dressed him and sat him on a throne.|Cadaver Synod|(corpse|trial)
El Salvador and Honduras fought a four-day war linked to ___|soccer|football;a soccer game;a soccer match;soccer games|a stolen parrot;coffee beans;a beauty contest;a bridge;a goat|There were bigger problems, but the matches set it off.|Football War|football
Two Italian cities once went to war, and it’s remembered for a stolen ___|bucket|wooden bucket|pizza recipe;bell;horse;statue’s nose;wheel of cheese|The winners still have it.|War of the Bucket|bucket
In 1859, America and Britain nearly went to war over a dead ___|pig|hog|horse;whale;king’s parrot;cow;beaver|The story goes that it was eating somebody’s potatoes.|Pig War (1859)|pig
In 1838, France attacked Mexico, partly over damage to a ___|pastry shop|bakery;bakers shop;baker's shop;cake shop;pastry chef's shop|vineyard;hat shop;statue;puppet theater;perfume store|It’s known as the Pastry War.|Pastry War|pastry
In World War II, a secret US Army unit fooled the enemy with inflatable ___|tanks|tank|cows;soldiers’ wives;submarines;castles;bridges|It was called the Ghost Army.|Ghost Army|inflatable
In World War II, Britain claimed its pilots could see in the dark because they ate ___|carrots|carrot|owls;cat food;fish eyes;spinach;raw onions|Really, they had radar.|Carrot|(night|dark)
In World War II, Britain planned to build an aircraft carrier out of ___|ice|ice and sawdust;ice and wood pulp;pykrete;frozen water|cork;bamboo;concrete;old buses;rubber|It was mixed with wood pulp so it wouldn’t melt so fast.|Project Habakkuk|ice
In World War II, America tested tiny bombs carried by ___|bats|bat|squirrels;kites;toy trains;owls;frogs|Some got loose and set fire to the test base.|Bat bomb|bat
# place
In 1968, London Bridge was sold to a man who moved it to ___|Arizona|america;the us;lake havasu city;the united states;usa|Australia;Texas;his garden in Paris;Dubai;Scotland|It was taken apart and shipped there block by block.|London Bridge (Lake Havasu City)|Arizona
In 1925, a con man managed to sell the ___|Eiffel Tower||Mona Lisa’s frame;English Channel;Vatican;Colosseum;River Seine|Then he went back and tried it again.|Victor Lustig|Eiffel
# fame
When the Mona Lisa was stolen in 1911, police questioned ___|Picasso|pablo picasso|Charlie Chaplin;Harry Houdini;the pope;Leonardo’s grandson;Claude Monet|He hadn’t done it.|Mona Lisa|Picasso
In 1961, a museum in New York hung a Matisse picture ___ for 47 days|upside down|upside-down;the wrong way up;the wrong way round|in the bathroom;backwards;outside;in the elevator;behind a door|Thousands of people walked past before anyone noticed.|Le Bateau|upside
A piece of art that sold for $6.2 million was a ___ taped to a wall|banana||sandwich;dollar bill;shoe;fish;toothbrush|The man who bought it ate it.|Comedian (artwork)|banana
# sport
There’s a real sport that mixes boxing with ___|chess||ballet;karaoke;knitting;trampolines;cooking|You swap every few minutes, and you can win at either one.|Chess boxing|chess
There’s an extreme sport where people climb mountains and do some ___|ironing|the ironing|knitting;vacuuming;baking;yodeling;taxes|People have done it underwater and while skydiving.|Extreme ironing|iron
# invent
In Europe, high heels were first worn by ___|men|soldiers;horse riders;noblemen;male nobles|witches;giants;bakers;clowns;farmers in mud|They kept a rider’s feet in the stirrups.|High-heeled shoe|(Persia|rid(ing|er))
Silly Putty came from trying to make fake ___|rubber||cheese;skin;teeth;marble;eyeballs|Rubber was hard to get in World War II.|Silly Putty|rubber
Treadmills were once used to punish ___|prisoners|criminals;prisoner;inmates;convicts|late trains;sailors’ wives;lazy horses;bad actors;cheating bakers|Some days they climbed the height of a mountain.|Penal treadmill|prison
Chainsaws were first invented to help with ___|childbirth|surgery;giving birth;births;babies;bone surgery;operations|ice sculpting;cheese;haircuts;ship building;grave digging|They were small and hand-cranked, but still.|Chainsaw|symphysiotomy
# space
A day on Venus is longer than its ___|year|years|beard;own diameter;moon;summer vacation;shadow|It spins that slowly.|Venus|longer
# place
Maryland’s official state sport is ___|jousting|joust|crab racing;arm wrestling;log rolling;hopscotch;pie throwing|They mostly go for rings, not each other.|Jousting|Maryland
Utah’s official state snack is ___|Jell-O|jello;jelly|trail mix;salted ice;corn nuts;beef jerky;fry sauce on toast|People there eat a lot of it.|Jell-O|Utah
Oklahoma’s official state vegetable is the ___|watermelon|water melon|onion ring;pickle;tumbleweed;pumpkin;hot dog|Yes, it’s a fruit. They voted on it.|Watermelon|Oklahoma
# past
George Washington ran one of the country’s biggest ___|whiskey distilleries|distilleries;distillery;whiskey distillery;whisky distillery;whiskey businesses|wig shops;bakeries;zoos;dance schools;tooth factories|It made thousands of gallons a year.|George Washington|distill
Andrew Jackson’s parrot was thrown out of his funeral for ___|swearing|cursing;cussing;swearing a lot;bad language|stealing a hat;dancing;biting the widow;snoring;eating the flowers|It’s said to have learned from him.|Poll (parrot)|(swear|curs|profan)
# fame
Nintendo’s Kirby was named after a ___|lawyer|attorney|vacuum cleaner salesman;baker;type of balloon;goldfish;town in Ohio|John Kirby won a big court case for them over Donkey Kong.|Kirby (character)|John Kirby
When Pac-Man first came out in Japan, he was called ___|Puck Man|puckman;puck-man|Mr. Chomp;Pizza Boy;Dot Eater;Yellow Ken;Munchie|They worried somebody would scratch the P into something ruder.|Pac-Man|Puck
# past
In World War II, prisoners were sent Monopoly sets with secret ___ inside|maps|map;files;compasses;money;real money|sandwiches;radios;love letters;mustaches;whistles|Files and compasses too, to help them break out.|History of Monopoly|map
# food
Fortune cookies most likely come from ___|Japan||Texas;Italy;a prison;France;a printing mistake|You’ll have a hard time finding them in China.|Fortune cookie|Japan
Before they were orange, a lot of carrots were ___|purple|yellow;red;white|blue;round;illegal;square;hairy|You can still buy them that way.|Carrot|purple
# past
Ancient Egyptians slept on pillows made of ___|stone|rock;wood;stones|live cats;sand;papyrus;bread;crocodile skin|They kept your head up and the bugs out.|Pillow|stone
The Roman emperor Caligula is said to have wanted to make his ___ a top politician|horse||barber;goat;left sandal;pet eel;chef|Incitatus had his own marble stable.|Incitatus|consul
In 1858, London’s Parliament nearly had to move because of a ___|smell|stink;bad smell;stench;horrible smell|ghost;swarm of bees;loud neighbor;giant pothole;goose|They called it the Great Stink. It got them to build proper sewers.|Great Stink|(stink|smell)
# invent
The first computer mouse was made of ___|wood||cheese boxes;rubber;glass;an old shoe;brass|It had one button and two metal wheels.|Computer mouse|wood
The first known vending machine sold ___|holy water|water|olives;poems;tiny scrolls;lucky teeth;sandals|A Greek engineer built it about 2,000 years ago.|Vending machine|holy water
Instead of toilet paper, ancient Romans used a ___ on a stick|sponge|sea sponge;wet sponge|dead fish;feather;lemon;leaf;kitten|Some think everybody shared.|Xylospongium|sponge
# animal
An owl’s eyes aren’t round. They’re shaped like ___|tubes|tube;cylinders;cones|almonds;stars;bananas;dice;teardrops|That’s why they turn their whole head.|Owl|(tub|elongated)
Dolphins call each other by ___|name|names;whistles;whistling;name whistles;their names|phone;number;height;burping;favorite fish|Each one has its own whistle.|Bottlenose dolphin|signature
# place
In hot weather, the Eiffel Tower gets ___|taller|bigger;longer;tall|sticky;louder;a bit see-through;closed for naps;pinker|The metal grows by up to about seven inches.|Eiffel Tower|(expan|taller|height)
There’s a lake in Australia that’s bright ___|pink||orange;gold;silver;turquoise with stripes;black|Lake Hillier. The color comes from tiny living things.|Lake Hillier|pink
Antarctica has a waterfall that looks like it’s made of ___|blood||milk;gold;ink;melted cheese;glass|It’s iron rusting in very salty water.|Blood Falls|(red|blood)
A burning crater in Turkmenistan is nicknamed the Door to ___|Hell|hell;gates of hell|Nowhere;Mars;Grandma’s;Texas;Breakfast|It’s a gas field that’s been on fire for decades.|Darvaza gas crater|Hell
When Liechtenstein’s army of 80 last went to war, it came home with ___|81 people|81;81 men;one extra man;an extra person;a new friend;one more person;81 soldiers|no pants;a stolen flag;three cows;the wrong flag;just 12 people|The story goes that they made a friend along the way.|Military of Liechtenstein|81
Singapore has banned the sale of ___|chewing gum|gum;bubble gum|umbrellas;yo-yos;hot dogs;whistles;kites|People kept sticking it on train doors.|Chewing gum sales ban in Singapore|gum
# sport
Olympic gold medals are mostly made of ___|silver||brass;chocolate;copper;steel;nickel|There’s only a thin layer of gold on top.|Gold medal|silver
Wimbledon keeps the pigeons away with a ___|hawk|harris's hawk;harris hawk;bird of prey|man in a cat suit;trombone;scarecrow;cannon;grumpy goose|His name is Rufus, and he has his own ID card.|Rufus the Hawk|Wimbledon
In 1966, the stolen World Cup trophy was found by a ___|dog|collie;dog named pickles;puppy|fisherman;nun;psychic;goalkeeper;garbage man|Pickles sniffed it out under a hedge.|Pickles (dog)|trophy
# fame
In the first season of Sesame Street, Oscar the Grouch was ___|orange||purple;polite;two feet taller;played by a dog;blue|He said he turned green on a swampy vacation.|Oscar the Grouch|orange
Cookie Monster says his real name is ___|Sid|sidney;sydney|Gary;Bartleby;Chip;Dougie;Norbert|He sang about it in 2004.|Cookie Monster|Sid
The blood in the Psycho shower scene was really ___|chocolate syrup|chocolate sauce;chocolate;hershey's syrup;hersheys syrup|ketchup;beet juice;red wine;motor oil;gravy|The movie’s in black and white, so nobody could tell.|Psycho (1960 film)|chocolate
Some of the raptor noises in Jurassic Park are really ___ mating|tortoises|turtles;tortoise;turtle|pandas;ducks;squirrels;hedgehogs;frogs|The sound team got a lot out of that trip.|Jurassic Park (film)|tortoise
Before it had real words, the Beatles song “Yesterday” was called ___|Scrambled Eggs|scrambled egg|Wet Socks;Tuesday Soup;My Old Shoe;Buttered Toast;Purple Pants|Paul McCartney sang about breakfast until he thought of something better.|Yesterday (song)|scrambled
# place
The man who made the world’s smallest park said it was home to ___|leprechauns|a leprechaun;leprechaun|dragons;his ex-wife;retired ants;vampires;Bigfoot|It’s two feet wide, in Portland, Oregon.|Mill Ends Park|leprechaun
The town of Rabbit Hash, Kentucky keeps electing a ___ as mayor|dog|dogs|rabbit;scarecrow;baby;statue;Santa Claus|It’s a fundraiser, and people pay to vote.|Rabbit Hash, Kentucky|mayor
# space
Buzz Aldrin’s mom had the perfect last name before she got married. It was ___|Moon||Star;Rockett;Armstrong;Orbit;Armstrong-Mars|Marion Moon. You couldn’t make it up.|Buzz Aldrin|Marion
# invent
The man who invented Vaseline said he ___ it every day|ate|eats;eat;ate a spoonful of;swallowed|slept in;painted with;talked to;shaved with;danced in|He lived to be 96.|Robert Chesebrough|(ate|eat|spoon)
As a kid, Benjamin Franklin invented wooden ___|swim fins|flippers;fins;swimming fins;paddles;swimming paddles|teeth;socks;pajamas;kites;pancakes|He wore them on his hands.|Swimfin|Franklin
`;
  // A short name for each story, so a room can remember which ones it has had.
  const id = q => { let h = 2166136261; for (let i = 0; i < q.length; i++) h = Math.imul(h ^ q.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const cut = t => (t ? t.split(';') : []);
  const list = [];
  let topic = '';                                               // which picture goes with it
  for (const l of FACTS.trim().split('\n')) {
    if (l[0] === '#') { topic = l.slice(2); continue; }
    const [q, a, alt, fakes, note, page, ...find] = l.split('|');
    list.push({ id: id(q), q, a, alt: cut(alt), fakes: cut(fakes), note, topic, page, find: find.join('|') });
  }
  root.PRESS_FACTS = list;
  if (typeof module === 'object' && module.exports) module.exports = list;
})(typeof self !== 'undefined' ? self : globalThis);
