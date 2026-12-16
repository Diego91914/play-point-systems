import "server-only";
import type { Rating, Riddle } from "./sounds-wrong-engine";

// Each line is a separately authored clue progression. The optional final field lists exact aliases.
const family = `
Clothes iron|I get hot when you turn me on.|My sole slides back and forth.|I flatten wrinkles before you put your shirt on.|iron,steam iron,clothing iron
Umbrella|I come out when everything gets wet.|Press my catch and my ribs spread.|Hold me over your head during a rainstorm.|brolly
Toaster|I get worked up when you push me down.|Two slots are enough for me.|I pop up browned slices at breakfast.
Pencil sharpener|I take a little off each time you stick something in.|Turn the blunt end and watch the curls fall.|I make a graphite writing tip pointy.|sharpener
Tape measure|Pull me out and I make a big deal about inches.|My little hook clings to the edge.|Builders read my marked ribbon to find the length.|measuring tape
Hose nozzle|Twist my head for a different kind of spray.|A squeeze can soak your shoes.|I screw onto a garden hose.|spray nozzle
Oven mitt|I let you grab something too hot to handle.|I have a thumb and plenty of padding.|Wear me to take a baking tray out of the oven.|oven glove
Colander|I get filled up and immediately let it all go.|My holes keep the good stuff inside.|I drain the water off pasta.|strainer,pasta strainer
Whisk|I go around fast until things get fluffy.|My wires make room for air.|I beat eggs without a motor.|egg whisk
Rolling pin|I keep going back and forth until you flatten out.|A handle at each end helps you push.|I roll pie dough into a sheet.
Ice tray|Fill my little cavities and leave me alone.|Twist me until the hard pieces pop out.|I mold water into cubes in the freezer.|ice cube tray
Kettle|I whistle when I get too hot.|I have a handle and a pouring spout.|I boil water for tea.|teakettle,tea kettle
Tongs|Squeeze me and I grab your dinner.|I let go when you relax your hand.|Use me to turn sausages on the grill.|kitchen tongs
Spatula|Slide me underneath and give it a flip.|My flat blade fits against a pan.|I turn pancakes without poking holes in them.|turner,pancake turner
Ladle|I dip low and come up full.|My long handle keeps your fingers dry.|I scoop soup into a bowl.|soup ladle
Salad spinner|Give me a few good pumps and things get drier.|My basket spins under a lid.|I shake rinse water off lettuce.
Pizza cutter|I can divide a room in eight with a few turns.|My cutting edge is a wheel.|I slice a round pizza all the way through its crust.|pizza wheel
Chopsticks|I work best when both of us move together.|Pinch with our tips rather than stab.|We're a pair of slender sticks for picking up noodles.
Grater|Rub against me and I leave little marks.|I'm covered in sharp raised holes.|I shred a block of cheese into flakes.|cheese grater
Funnel|I start wide and end in a tight spot.|Pour into my mouth without aiming too carefully.|I guide liquid into the narrow neck of a bottle.
Watering can|Tip me and I rain on whatever's below.|My spout has a shower head.|I water potted plants without a hose.
Seed packet|I have big promises for such a small envelope.|My instructions tell you how deep to put the contents.|I hold seeds for planting.
Wheelbarrow|Grab both handles and I'll carry the load.|I balance the weight on one wheel up front.|I haul dirt around a yard.|barrow
Rake|My teeth go all the way across.|Pull me toward you and I'll gather things.|I comb fallen leaves into piles.|leaf rake
Pruning shears|I want the growing tips and nothing else.|My two blades close with one hand.|I clip small branches and stems.|secateurs,hand pruners
Bird feeder|The regulars come back for the good stuff.|I hang outside with little places to perch.|I dispense seed for visiting birds.
Flowerpot|My bottom has a hole for when you overdo it.|Packing me with dirt gives me a purpose.|I hold soil and a plant on a windowsill.|plant pot,flower pot
Compost bin|I prefer your leftovers a little rotten.|Leaves and scraps slowly change inside me.|I turn garden and kitchen waste into material for the soil.
Rain gauge|I stand outside to see how wet it got.|My side has marks for small changes in depth.|I measure how much rain fell.
Garden stake|Push me down to help something stay up.|A soft tie holds my green partner against me.|I support a growing tomato stem.|plant stake,tomato stake
Stapler|I bite two things and leave them attached.|A press folds my metal legs underneath.|I fasten sheets of paper with staples.
Paper clip|I hold on without leaving any holes.|I'm a bent wire with a loop within a loop.|Slide me onto the corner of loose papers.|paperclip
Rubber band|I stretch to fit and snap when pushed too far.|I hug a bundle from every side.|I'm an elastic loop used to hold things together.|elastic band
Hole punch|I leave a neat little mess under the table.|Put the edge inside and push down.|I cut round holes in paper for a binder.|paper punch
Envelope|You lick a narrow strip and press it shut.|I keep the message hidden on the trip.|Put a stamp on me before mailing your letter.
Highlighter|I get loud when I go over the same line.|My color lets you see what's underneath.|I mark important words in fluorescent ink.|highlighting pen
Sticky note|I cling briefly without making a commitment.|My glue only runs along one edge.|Peel me from a pad to leave a quick reminder.|post it,post it note
Binder|Open my rings and I let everything go.|The papers inside have matching holes.|I store loose-leaf pages between rigid covers.|ring binder
Whiteboard eraser|One swipe and your brilliant plan vanishes.|Dry ink collects on my soft side.|I wipe marks off a dry-erase board.|dry erase eraser
Clipboard|I hold your work at the top while you stand.|My spring clip grips harder than your fingers need to.|Write on me when there is no desk.
Tripod|I spread three legs just to stand still.|I keep your hands out of the picture.|I hold a camera steady on uneven ground.|camera tripod
Headphones|I cover your ears and bring someone closer.|I have a separate sound channel on either side.|Wear me to listen to music privately.|earphones
Computer mouse|I wander around while you hold my back.|My wheel can take you far down the page.|Move me to control a computer pointer.|mouse
Power strip|There is room for several friends in a row.|I have one cord and a switch for the whole group.|I provide several electrical outlets from one wall socket.|extension strip
Webcam|I watch the room from above the screen.|A tiny light tells you when I'm on.|I send your picture on a video call.|web camera
USB flash drive|I travel with your secrets in my pocket.|Plug my metal end straight into a computer.|I carry files on a removable USB stick.|flash drive,thumb drive,usb drive
Keyboard|You can press all my buttons and still get nowhere.|My longest key gives you space.|I put typed letters on a computer screen.|computer keyboard
Remote control|I'm usually found in the cushions after dark.|I make things change without getting off the couch.|My buttons change the TV volume and channel.|tv remote,remote
Doorbell|I announce the visitor you weren't expecting.|Press me outside and hear me inside.|I'm the chime button beside your front door.|door bell
Smoke alarm|I can ruin breakfast from across the room.|My shriek starts when tiny particles reach me.|I'm a ceiling-mounted warning for smoke.|smoke detector
Baseball glove|I expect a hard ball to hit my palm.|I've got webbing where your hand doesn't.|Fielders wear me to catch throws.|baseball mitt
Tennis racket|People take a swing at me all afternoon.|I have a tight grid stretched inside an oval.|I send tennis balls back over the net.|tennis racquet
Bowling pin|I stand with nine friends and hope to stay up.|My favorite spot is right behind the first one.|A bowling ball knocks me down.|tenpin
Shuttlecock|I'm lighter at one end and I always turn around.|My feathers slow my flight.|Badminton players hit me across the net.|birdie,badminton birdie
Golf tee|You push me into the ground before taking a swing.|I hold a little round thing above the grass.|I support a golf ball for the first shot.
Hockey puck|I'm flat, fast, and constantly getting smacked.|I slide better when the surface freezes.|The hockey stick sends me into the goal.|puck
Jump rope|I go under and over while you stay in one spot.|A handle at each end sets my rhythm.|Skip over me repeatedly for exercise.|skipping rope
Swim goggles|I make it easier to see when you're all wet.|A stretchy strap pulls my sealed cups tight.|I keep pool water out of your eyes.|swimming goggles,goggles
Frisbee|I like a flick before I take off.|A spin keeps my wide rim level.|I'm a flying disc used in a game of catch.|flying disc,disc
Finish line|Everybody wants to cross me first.|I get all the attention at the end.|I mark where a race ends.
Belt|Pull me tight and I'll stay all day.|A little prong slips into one of my holes.|I go through loops to hold up trousers.
Zipper|I can bring two sides together with one pull.|My teeth meet down the middle.|I close a jacket or a bag.|zip
Shoelace|Thread me through before you tie me up.|My ends are capped so they don't fray.|I tighten a sneaker across the top.|shoe lace,lace
Hanger|I use one hook to hold both shoulders up.|I spend a lot of time crowded in the dark.|I hang shirts from the closet rod.|clothes hanger,coat hanger
Safety pin|I hide my sharp point when I'm closed.|My wire springs open when you press the clasp.|I fasten fabric when a button is missing.
Lint roller|I pick up whatever sticks to me.|Peel away my outside when it gets dirty.|I roll pet hair off clothing.
Apron|I hang around your neck and take the splatter.|I tie behind your waist.|I protect clothes while you cook.
Wool sock|I go on feet that can't get warm.|My fuzzy threads came from fleece.|I'm a knitted foot covering made from sheep's fiber.|woolen sock
Rain boots|I stand in puddles without soaking through.|My tall rubber sides protect your ankles.|Wear us to keep your feet dry in the rain.|wellies,galoshes
Button|Push me through a hole to keep things together.|A few stitches anchor me on the other side.|I fasten a shirt down the front.|shirt button
Octopus|I can hug several things at once.|My arms have little suction cups.|I'm an eight-armed sea animal.
Woodpecker|I can't resist knocking when I find a good spot.|I drum my beak against bark.|This bird hammers into trees for insects.
Porcupine|You might think twice before cuddling me.|My pointy coat discourages hungry neighbors.|I'm a rodent with a coat of sharp quills.
Chameleon|My eyes can mind two different businesses.|My tongue shoots out at lunch.|I'm the color-changing lizard with the curled tail.
Kangaroo|I always have room for one more in my pocket.|I bounce instead of walking when I'm in a hurry.|I'm a big Australian marsupial that carries a joey.
Penguin|I'm dressed formally even when I swim.|My wings work like flippers.|I'm a flightless seabird often seen waddling on ice.
Beaver|I cut down trees without touching a saw.|My wide tail can slap the water.|I build dams from mud and branches.
Snail|I leave a trail wherever I go.|My home coils up on my back.|I'm a slow mollusk that carries a shell.
Honeybee|There's a lot of buzz around my work.|I carry pollen on my legs.|I make honey in a hive.|honey bee,bee
Seahorse|Dad carries the babies in my family.|I wrap my tail around underwater plants.|I'm a small upright fish with a horse-shaped head.|sea horse
Windshield wiper|I sweep back and forth when things get slippery.|My rubber edge clears a curved path.|I wipe rain from a car's front glass.|wiper,windscreen wiper
Seat belt|I pull across you and click into place.|Yank fast and I stop giving slack.|I keep car occupants secured when the car stops suddenly.|seatbelt
Rearview mirror|I show you who is coming up behind you.|Tilt me when bright lights bother you.|I hang near the windshield and reflect traffic behind the car.|rear view mirror
Turn signal|I flash to get the attention of strangers.|A lever lets me flash on either side.|I tell other drivers which way the car will turn.|blinker,indicator
Bike pump|I work up pressure with every stroke.|My hose clips onto a little valve.|I put air into a bicycle tire.|bicycle pump,tire pump
Suitcase|Stuff me until you sit on my lid.|Some of us roll behind you at the airport.|I carry clothes and toiletries on a trip.|luggage
Passport|I collect stamps without writing any letters.|My first page has your photo and citizenship.|Show me at an international border.
Luggage carousel|I keep going around until somebody grabs their own.|Waiting crowds stand around my moving belt.|I deliver bags at airport baggage claim.|baggage carousel
Hotel key card|I open doors without any teeth.|A reader flashes when I am recognized.|Hotel guests tap me to unlock their room.|key card,hotel card
Travel pillow|I hug your neck without asking for a hug back.|My curved shape supports your head in a seat.|I'm the U-shaped cushion people carry on flights.|neck pillow
Rainbow|I show up after you've been good and soaked.|I only work when light hits droplets at the right angle.|I'm a colored arc across the sky after rain.
Icicle|I get longer by dripping.|I grow downward until the weather warms up.|I'm a point of hanging ice under a roof.
Pinecone|I open up when it gets dry.|My overlapping scales once held seeds.|I fall from a pine tree.|pine cone
Cactus|I'm better admired without a squeeze.|I store water through long dry spells.|I'm a desert plant often covered in spines.
Acorn|I have a cap but no graduation plans.|Squirrels bury me for later.|I'm the nut that can grow into an oak.
Toothbrush|I go in your mouth twice a day in a perfect world.|My bristles work around the gumline.|Use me with toothpaste to scrub your teeth.
Nail clippers|A little squeeze takes the edge off.|My curved jaws leave small crescent-shaped pieces.|I trim your fingernails.|nail clipper,clippers
Hair dryer|I blow hot air until you look more presentable.|Mine is a job best done on wet strands.|I dry the hair on your head with a fan.|blow dryer,hairdryer
Comb|I have many teeth and never bite.|Pull me through gently where it's tangled.|I separate and straighten strands of hair.|hair comb
Soap dispenser|Push down and I give you a little squirt.|I usually sit beside the sink.|I pump liquid soap into your palm.|soap pump
`;
const cheeky = `
Massage chair|I get you to sit down and then make you moan.|Different settings work on different spots.|My rollers knead your back without a masseuse.
Electric blanket|Turn me on before you get under me.|I have a cord and multiple heat settings.|I warm the bed using electricity.|heated blanket
Memory foam pillow|I remember the shape of your head for a while.|I slowly rise when you lift off.|I cushion your neck with slow-rebound foam.|memory foam
Mattress topper|Put me on top and tonight might go better.|A couple of soft inches make a difference.|I add a removable cushion above your mattress.
Body pillow|I fit nicely between your knees all night.|I'm much longer than the one under your head.|I'm a long pillow you hug while sleeping.
Shower curtain|Pull me closed before you get wet.|My rings slide along a bar.|I keep the shower spray off the bathroom floor.
Plunger|I need a tight seal and a few good thrusts.|My rubber cup makes pressure in both directions.|I clear a clogged toilet.|toilet plunger
Corkscrew|I twist my way in before you pull hard.|The handle gives you leverage against the neck.|I remove a cork from a bottle.|wine opener
Egg separator|I let the slippery part through and keep the round bit.|Crack one over me and wait for the white to drain.|I split the yolk from a raw egg.|yolk separator
Pastry bag|Squeeze me slowly if you want a pretty finish.|Change my tip for a different shape.|I pipe frosting onto cakes.|piping bag,icing bag
Cherry pitter|Line up the little red one before you squeeze.|My rod pushes out the hard core.|I remove the stone from cherries.|cherry stoner
Garlic press|Put a clove inside me and squeeze until it comes out.|The peel can stay behind in my chamber.|I mince garlic through tiny holes.
Turkey baster|Squeeze me first and let go when I'm in the juices.|My bulb draws liquid into a long tube.|I drizzle the roasting liquid back over a turkey.|baster
Citrus reamer|Give me half and I'll twist until it's spent.|My ridges scrape the juicy pockets open.|I extract juice from a cut lemon by hand.|lemon reamer
Butter churn|You can shake me till you get something spreadable.|Cream turns thick after enough agitation.|I make butter from cream.|churn
Potato masher|I like them hot, peeled, and soft enough to give.|My handle drives a grid straight down.|I crush cooked potatoes for a side dish.|masher
Popover pan|Mine get taller when the kitchen heats up.|My deep cups hold thin egg batter.|I bake airy rolls that rise above the rim.
Melon baller|I scoop out neat little balls in pairs if you let me.|My round bowl cuts as it turns.|I shape melon flesh into spheres.|melon scoop
Salad dressing shaker|Shake me till the two of us stop separating.|My lid keeps vinegar and oil from escaping.|I mix and pour vinaigrette for salad.|dressing shaker
Egg timer|I watch the clock so you don't end up with a hard one.|My alarm can tell you when to take it out.|I time eggs as they cook.|kitchen timer
Garden dibber|I make the hole before you put anything in.|A depth mark helps you stop in time.|My pointed shaft pokes planting holes for seeds.|dibble
Hedge trimmer|I take the fuzzy bits off the sides.|My toothed blades cut quickly along a straight edge.|I shape bushes into a neat hedge.|hedge clippers
Plant mister|My light spray gets everywhere if you aim too high.|I turn water into a floating cloud of droplets.|Use me to mist houseplant leaves.|mist bottle
Garden kneeler|I make it easier to stay on your knees longer.|My foam pad keeps gravel out of the equation.|I cushion your knees while you weed flower beds.|kneeling pad
Rooting hormone|A little powder on the base encourages new growth.|Dip the fresh cut stem before putting it into soil.|I help a plant cutting grow roots.|rooting powder
Sod roller|Fill me up and my weight will smooth your bumps.|I leave a broad stripe with every pass.|I press fresh sod flat against the ground.|lawn roller
Trellis|Climb all over me and I'll back you up.|My crossing slats give vines something to grab.|I support climbing plants in the garden.
Peat pellet|I swell when I get wet and stay together in a net.|I start as a compact disk.|I expand into a little seed-starting plug.
Hose reel|Crank my handle and I draw the length back in.|I prevent loops and tangles beside the house.|I coil up a garden hose for storage.|garden hose reel
Lawn sprinkler|I swing back and forth and spray both sides.|My moving jets cover the grass evenly.|I water a lawn with a pattern of streams.|sprinkler
Shredder|Slide it in too thick and I'll chew it halfway.|I leave a pile of strips under the slot.|I destroy documents so they can't easily be read.|paper shredder
Laminator|Feed it in gently and it comes out hot and glossy.|Heated rollers seal a clear sleeve.|I coat paper in protective plastic.|laminating machine
Standing desk|A little push gets me up in front of everyone.|My legs are adjustable while the top stays level.|I let you work at a computer without sitting.|sit stand desk
Label maker|Tell me what to call it and I'll stick to that.|A narrow tape comes out of my slot.|I print adhesive labels for drawers and supplies.|label printer
File cabinet|Pull on one handle and a whole life's business slides out.|My hanging folders have tabs.|I store paperwork in deep drawers.|filing cabinet
Desk fan|I blow best when you face me directly.|My head can turn side to side.|A little electric fan that sits on your work surface.|desktop fan
Correction tape|Run me over your little mistake and it disappears.|I leave a thin white strip you can write on.|I cover ink errors without waiting for liquid to dry.
Pencil grip|Slide me on before you start squeezing too hard.|Rubber gives your fingers a softer place to land.|I fit around a pencil to help you hold it.
Three-ring binder dividers|I keep different sides from getting mixed up.|My tabs stick out where you can grab them.|I separate subjects inside a three-ring notebook.|binder dividers,dividers
Desk lamp|I turn on when you touch just the right spot.|My short arm keeps the light pointed down.|I illuminate the work on top of your desk.|table lamp
Charging cable|Push my end in and give me a minute to get you going.|I work better when the connection isn't loose.|I connect your phone to a charger.|charger cable,phone cable
Wireless charging pad|Put it down right on my sweet spot.|A charging coil is hidden inside my flat body.|I power up a compatible phone without plugging a cable into it.|wireless charger
Game controller|Hold me with both hands and use your thumbs.|My sticks move things you can't touch.|I control a console video game.|gamepad,controller
Microphone|Get close to me and lower your voice.|My grille protects a sensitive capsule.|I pick up voices for recording or amplification.|mic
Router|I'm no good to you from three rooms away.|I help your devices talk to a network.|I send out the Wi-Fi signal at home.|wifi router,wireless router
Laptop cooling pad|I blow from below when you get too hot on my lap.|My flat grate often hides more than one fan.|I help keep a notebook computer cool.|laptop cooler
Joystick|Grip my shaft and nudge me wherever you want to go.|I spring upright when you release me.|I steer a game or flight simulator with a tilting stick.
Projector|The farther I back up, the bigger it gets.|The room looks better when the lights go out.|I cast a video image onto a wall or screen.|video projector
Ring light|Look through my hole and you'll see yourself differently.|I brighten evenly around the lens.|I'm a circular lamp used for portraits and video calls.
Touchscreen stylus|I'll let you tap with the tip all you like.|I draw on glass without leaving ink.|I'm a pen-shaped tool for a tablet screen.|stylus,digital pen
Resistance band|The farther you stretch me, the more I pull back.|I make simple repetitions surprisingly difficult.|I'm an elastic strip for strength exercises.|exercise band
Foam roller|Lie on top of me and move slowly over the sore spots.|I roll under your own weight.|I massage tired muscles with a cylinder of dense foam.|muscle roller
Kettlebell|Swing me between your legs and don't let go.|The handle sticks up over my round iron body.|I'm the weight used for two-handed swings.
Balance board|Give me a little tilt and I'll make you use your whole body.|One platform rocks over a curved bottom.|I train stability by making you stand on an unstable surface.|wobble board
Yoga block|Reach for me if you can't quite go all the way down.|You can turn me on three sides for three heights.|I give your hand a firm resting spot during a yoga pose.|yoga brick
Pull-up bar|Hang from me until you can get your chin over it.|I often wedge into a doorway.|I support exercises that lift your body with your arms.|pull up bar,chin up bar
Bicycle saddle|Adjust me before a long ride or you'll be sore tomorrow.|I sit just over a frame's seat post.|I'm the seat on a bicycle.|bike seat,bicycle seat,bike saddle
Swim cap|Stretch me over the top before you get wet.|Silicone keeps me tight and smooth.|I keep swimmers' hair tucked against their heads.|swimming cap
Golf divot tool|Slide my two prongs in around the edges.|Push the turf back gently rather than lifting the middle.|I repair a ball mark on a putting green.|pitch mark repair tool,divot tool
Racing bib|Pin me in front so everyone can see your number.|Sometimes a timing chip is hidden in my back.|I'm the number worn by a runner in an organized race.|race bib
Suspenders|Pull me over both shoulders to keep everything up.|My clips attach at the waistband.|I hold your pants up without a belt.|braces
Bow tie|Struggle with my little knot before you go out.|I spread into two neat wings under your chin.|I'm the formal neckwear often worn with a tuxedo.
Shoe horn|Slide me gently down the back and press your foot in.|My curved surface protects the heel counter.|I help you slip on tight shoes.|shoehorn
Cufflinks|I keep both ends together without a button.|Push me through the holes and turn my little bar.|I close the cuffs of a dress shirt.|cuff links
Drawstring|Pull both ends and watch my opening close.|Sometimes I disappear inside the seam in the wash.|I cinch a hoodie or a waistband.|draw cord
Compression socks|Things are tighter around the ankles for a reason.|Pressure changes as I go up the leg.|I'm snug hosiery that helps support circulation.
Hat stretcher|Twist my center until there is more room for your head.|I sit inside the brim while the material relaxes.|I make a tight hat fit a bigger head.|cap stretcher
Shoe tree|Leave me inside overnight to help hold the shape.|A cedar body can absorb a little moisture.|I keep stored dress shoes from creasing.
Collar stay|Slide me into the slit under the point.|I keep a small flap from curling up.|I stiffen the pointed end of a shirt collar.
Velcro strap|Press the fuzzy side and prickly side together.|Pull them apart and the whole room hears it.|I'm a reusable strap with a hook-and-loop fastener.|hook and loop strap,velcro
Clam|I lock up tight when someone touches me.|I have two shell halves joined by a hinge.|I'm a burrowing shellfish often dug from the sand.
Peacock|I pop it open whenever I need a little attention.|My fan is covered with a lot of fake eyes.|I'm the male bird with a huge, colorful train.|peafowl
Sea cucumber|Squeeze around my middle and I'm pretty squishy.|I spend much of my time on the seafloor.|I'm an elongated echinoderm named after a salad vegetable.
Pufferfish|Give me a fright and I grow to an impressive size.|I swallow water to make myself round.|I'm the fish that inflates to deter predators.|blowfish,puffer fish
Skunk|Get close enough and you might regret the whole evening.|I raise my tail before using my defense.|I'm the black-and-white mammal known for a strong spray.
Fiddler crab|One of my claws is comically bigger than the other.|I wave it on the mudflat to get noticed.|I'm the small shore crab named for a musician.
Swordfish|Mine sticks straight out wherever I swim.|My long bill can slash at a group of fish.|I'm the large ocean fish named for a blade.
Oyster|Pry open my shell and there might be something pretty inside.|I filter water while staying in place.|I'm a bivalve often served on the half shell.
Barnacle|Once I latch on, I stay there for good.|My hard shell looks like a tiny volcano.|I'm a crustacean that sticks to rocks and ship hulls.
Earthworm|A good soak can bring me out of my hole.|My segments help me push through soil.|I'm the long, legless garden animal that aerates the dirt.|worm
Spark plug|Put me in my place and I'll get things firing.|A tiny gap is all the current has to cross.|I ignite the fuel-air mixture in a gasoline engine.
Car jack|Get me underneath before you ask me to lift.|I raise one corner at a time.|I lift a vehicle so you can change a tire.|tire jack,jack
Dipstick|Pull me out, wipe me off, and stick me back in.|The mark near my tip tells you how much is left.|I check the level of engine oil.|oil dipstick
Tow hitch|Back up slowly until the ball fits beneath the socket.|I hold fast when a trailer tugs.|I connect a trailer to a vehicle.|trailer hitch
Fuel cap|Twist till I click and call it good.|I live behind a little door on the side of the car.|I seal the opening to the vehicle's fuel tank.|gas cap
Hotel blackout curtains|Close me and the neighbors won't see a thing.|My heavy liner keeps the morning sun out, too.|I darken a hotel room enough to sleep after dawn.|blackout curtains
Camping air mattress|Fill me until I'm firm but leave a little give.|A valve lets me go flat by morning if it's loose.|I'm an inflatable bed campers roll up during the day.|air mattress,air bed
Packing cube|Stuff my little opening before you zip me shut.|Several of us fit neatly side by side in a case.|I organize clothes into fabric compartments for travel.
Airplane tray table|You can lower me when you're ready to eat.|My latch holds me upright for landing.|I fold down from the seat in front of you on a plane.|tray table
Hotel door wedge|Jam me in tight if you want the door to stay put.|I get thicker toward the back.|My sloping rubber body props open a door.|doorstop,door wedge
Stalactite|I hang from above and take ages to get longer.|Water drips from my mineral tip.|I'm the cave formation attached to the ceiling.
Geyser|Everyone watches the hole until I finally blow.|Pressure builds in hot water below.|I erupt with water and steam from the ground.
Mud volcano|I bubble over when the gas needs somewhere to go.|My mess cools into a mound of gray sediment.|I erupt a slurry instead of molten rock.
Sand dune|A steady wind moves my rounded profile little by little.|Grains spill down my steep side.|I'm a hill made of windblown sand.|dune
Puffball fungus|One good squeeze can send a cloud into the air.|My ripe body has spores inside.|I'm a ball-shaped fungus whose spores can puff out when disturbed.|puffball mushroom,puffball
Loofah|I get softer after a good soaking.|I work best in small circles with some soap.|I'm the fibrous sponge people scrub with in the shower.|luffa,shower loofah
Cotton swab|My soft little head fits into surprisingly small places.|I have cotton wrapped around one or both ends.|Use me to dab makeup or clean a tiny surface.|cotton bud,q tip
Tongue scraper|Stick it out and I drag gently from back to front.|My curved edge collects a thin coating.|I clean the surface of your tongue.
Shaving brush|Work me in little circles until the foam is thick.|My bristles lift hairs before the blade goes by.|I apply lather to the face before a shave.
Bath bomb|I start fizzing the second I go in.|Color and fragrance spread as I dissolve.|Drop me into a filled bathtub for a scented soak.
`;
const adults = `
Hammock|We got into it together and spent the night rocking.|Two strong anchors kept us off the dirt.|I hang between trees as a little outdoor bed.
Ratchet strap|One tug and she told me to go tighter.|A clicking handle keeps my webbing from slipping back.|I secure a load to a truck or trailer.|tie down strap
Hot tub|Everybody shed a layer before piling into me.|Turn the jets up when you want more bubbles.|I'm a heated outdoor pool for soaking.|spa,jacuzzi
Bidet|He said to sit down, relax, and let the warm jet do the rest.|My spray is adjustable for comfort and aim.|I wash you after you use the toilet.
Heated towel rack|She hung both damp ones over me after their shower.|My metal bars feel warm even when the room is cold.|I warm and dry towels on the bathroom wall.|towel warmer,heated towel rail
Electric toothbrush|I started vibrating the second she pressed my button.|A timer tells you when to switch sides.|My powered brush head cleans your teeth.|powered toothbrush
Suction cup hook|Lick the back and press me firmly against the shower wall.|A little tab breaks my grip when you're done.|I hang objects by sticking to tile with suction.|suction hook
Wine aerator|He wanted it to breathe before any of us put it to our lips.|The stream meets air as it falls through my chamber.|I aerate wine on its way into the glass.|aerator
Pepper mill|He twisted me over her plate until she said that was plenty.|A grinding mechanism breaks up whatever fills my chamber.|I crush whole peppercorns right before serving.|pepper grinder
Cucumber ribbon peeler|Take long strokes while you hold the cool green end.|My swiveling blade cuts thin flexible strips.|I peel strips off vegetables for garnishes.|vegetable peeler,peeler
Dough scraper|Run my edge underneath or it'll stick to your worktop.|I can divide the soft mass with a quick push.|I lift and portion bread dough at a baking bench.|bench scraper,bench knife
Meat thermometer|Slide me into the thickest part and wait for the number to settle.|Bone can skew my reading if my tip touches it.|I measure the internal temperature of a roast.|food thermometer,cooking thermometer
Immersion blender|Put my head in the hot stuff before you switch me on.|The guard around my blade keeps the splashes down.|I puree soup right inside its cooking pot.|stick blender,hand blender
Pasta machine|Start wide and tighten it a little every time you put it through.|My two rollers stretch out the flattened sheet.|I roll fresh pasta dough into thinner sheets.|pasta roller,pasta maker
Mortar and pestle|Push down and work it around until the whole room can smell it.|My heavy club fits a rough, rounded bowl.|I crush spices and herbs by hand.|pestle and mortar
Waffle iron|Release the latch before you open me or the hot filling might spill.|A pair of gridded plates heats the batter from both sides.|I cook batter into square-pocketed breakfast cakes.|waffle maker
Egg slicer|She set it on its side and lowered all the wires at once.|My base cradles the oval while I cut.|I turn a peeled hard-boiled egg into even slices.
Soda siphon|A little gas inside me makes the next squeeze more exciting.|A pressurized chamber pushes liquid up my tube.|I dispense carbonated water.|seltzer bottle,seltzer siphon
Whipped cream dispenser|Shake me upside down before you squeeze the trigger.|A gas cartridge pushes a soft topping through the nozzle.|I pipe airy whipped cream from a pressurized canister.|cream whipper
Muddler|She told me to press gently because the leaves only needed bruising.|My blunt end reaches the bottom of the glass.|I crush mint and lime when making cocktails.|cocktail muddler
Drip irrigation emitter|I keep the root zone moist with a slow, steady drip.|Twist my cap if you need more flow.|I release water from a drip irrigation line at an individual plant.|drip emitter
Soil moisture meter|Stick my probe in deeper before you tell me how wet it is.|My scale ranges from dry to fully soaked.|I check whether a potted plant needs watering.|moisture meter
Pond pump|She warned me to submerge the whole thing before turning it on.|My intake moves water continuously through a hose.|I circulate water in a garden pond.|water feature pump
Garden auger|He spun the shaft and sunk it deep enough for the next bulb.|My spiral carries loose dirt up as I turn.|I drill round planting holes in soil.|soil auger,planting auger
Bonsai wire|I wrap around a young branch while it learns to bend.|My soft metal stays where you shape it.|I train branches on miniature trees.|bonsai training wire
Grow light|We drew the curtains and turned on the artificial sun.|My spectrum is chosen for leaf growth.|I help seedlings grow indoors without enough daylight.|plant light
Cold frame|Lift my glass top a little so the young shoots don't overheat.|I act like a small unheated greenhouse.|I protect low garden plants from frost under a clear lid.
Bulb planter|She sank me into the dirt, then dropped one in each hole.|The short cylinder lifts out a plug of earth.|I make planting holes for tulips and daffodils.
Oscillating hoe|I like a quick push followed by a good pull.|My loop blade moves slightly in both directions.|I slice weeds just below the garden surface.|stirrup hoe,scuffle hoe
Water butt|After a wet night I was finally full to the top.|My tap lets you draw off what the gutter collected.|I store rainwater from the roof for the garden.|rain barrel
Book scanner|He told her to spread it wider before he took the shot.|A cradle supports the open binding.|I digitize book pages without removing them.|overhead scanner
Staple remover|Get my little jaws under both ends before you squeeze.|I pull the curled wire free intact.|I remove staples from paperwork.|unstapler
Self-inking stamp|Press me once and I leave my mark all over your paperwork.|My die flips into an ink pad between impressions.|I repeatedly print the same office stamp without a separate ink pad.|office stamp
Desk drawer lock|Only the right key gets into my private compartment.|My cam turns behind the front panel.|I keep a desk drawer shut until you unlock it.|drawer lock
Dry erase marker|He took my cap off and said he hoped I wasn't dried up.|My felt tip leaves ink that wipes off.|I write on a whiteboard with removable ink.|whiteboard marker,dry-erase marker
Paper guillotine|He said one firm stroke would take the whole edge off.|My long blade comes down on a hinged arm.|I cut stacks of paper in straight lines.|paper cutter,paper trimmer
Letter opener|Slide my smooth blade under the flap without tearing it.|I separate the sealed fold from the paper behind it.|I open an envelope neatly.|envelope opener
Retractable badge reel|She gave it a pull and it sprang right back against her.|A cord hidden inside the clip winds itself back in.|I keep a work ID attached while you scan it.|badge reel
Presentation clicker|He could make the whole room stare by touching one little button.|A laser dot shows where he wants your attention.|I advance slides without touching the computer.|slide remote,presentation remote
Index card box|She fits a surprising number of dates into me.|I separate them with alphabetic tabs.|I store small handwritten reference cards upright.|recipe card box
Phone tripod clamp|Spread my jaws to make room for the wider one.|A threaded mount holds me above three legs.|I grip a phone for steady hands-free filming.|phone clamp
Ethernet coupler|Both ends went in with a satisfying little click.|Each of my two jacks accepts the same eight-contact plug.|I join two Ethernet cables end to end.|network cable coupler,rj45 coupler
External hard drive|He carried me around all night because he couldn't leave his private files behind.|I come in a separate case with a USB connection.|I store backups outside your computer.|portable hard drive,external drive
Headset stand|Leave it hanging on me when the session is over.|My little arch keeps the band from stretching on the desk.|I hold headphones upright when they aren't in use.|headphone stand
Macro lens|The closer you get, the bigger the tiny details look.|I can focus much nearer than a normal portrait lens.|I photograph small subjects like insects at high magnification.
Camera shutter release|Hold it half down before the decisive squeeze.|Mine can work on a cord or by remote.|I trigger a photo without bumping the camera body.|shutter remote,remote shutter
Fiber optic connector|It takes a gentle insertion and spotless ends to get a connection.|My tiny polished face brings two light paths together.|I join strands that transmit data as light.|fiber connector
Mechanical keyboard switch|We argued about which one felt best under our fingers.|Mine has a stem and a spring beneath a keycap.|I register a keypress on a mechanical keyboard.|key switch
Thermal paste|She put one little dab in the center before pressing them together.|I fill microscopic gaps between two hot surfaces.|I transfer heat from a processor to its cooler.|thermal compound
Cable sleeve|Slide the whole unruly bundle inside me before anyone sees it.|My braided body expands to take more cords.|I tidy several computer cables inside one flexible cover.|cable wrap
Grip trainer|Squeeze hard and try to hold it there for a count of five.|My spring pushes two handles apart.|I strengthen your hand for gripping.|hand gripper,grip strengthener
Decline bench|They strapped their ankles in before lying back at an angle.|My head end sits below my foot end.|I provide a sloped platform for decline presses or sit-ups.
Barbell collar|Clamp one at each end before you start lifting.|I stop heavy disks from sliding outward.|I secure weight plates to a bar.|weight collar,barbell clip
Boxing mouthguard|Warm me first, then bite down until I take your shape.|My molded plastic cushions a blow.|I protect your teeth during sparring.|mouth guard,gum shield
Gym lifting belt|He tightened me around his middle before picking up something heavy.|A wide band presses around the abdomen and lower back.|I brace the torso during heavy lifts.|weightlifting belt,lifting belt
Pedal toe clip|Get the front half in first and tighten the little strap.|I keep a shoe from slipping forward off the pedal.|I secure a cyclist's toes to a flat bike pedal.|toe cage
Grip chalk|She rubbed me into her palms so nothing slipped when it mattered.|I absorb sweat and leave a white dust behind.|Climbers put me on their hands before gripping holds.|climbing chalk,gym chalk
Tennis overgrip|She started at the bottom and wrapped tightly up the shaft.|The thin strip overlaps as it spirals.|I replace the tacky outer wrap on a racket handle.|overgrip
Shot put|He nestled it against his neck before pushing it out.|A heavy metal sphere is my only equipment.|I'm the track-and-field ball thrown from a circle.|shot
Lacrosse pocket|He adjusted the strings to get the perfect amount of give.|The ball rests in a mesh pouch at the end of the shaft.|I cradle a ball in the head of a lacrosse stick.|lacrosse net,stick pocket
Garter|She rolled me up her leg until I hugged the right spot.|Sometimes my elastic is dressed with lace.|I traditionally keep a stocking from sliding down.|stocking garter
Corset lace|She told him to pull both sides evenly, then ask if she could breathe.|I zigzag through eyelets up the back.|I adjust the fit of a tightly structured bodice.|corset lacing
Velvet gloves|She took one off slowly, finger by finger.|The plush fabric catches the light if you stroke it backward.|I'm a pair of hand coverings made with a soft raised pile.|velvet glove
Tuxedo cummerbund|He put me on around his waist before the black-tie rendezvous.|My pleats run horizontally across the front.|I cover the waistband between a dress shirt and tuxedo trousers.|cummerbund
Boot jack|Step on one side and the other will pull it off for you.|My notch holds the heel while your foot rises.|I help you remove tight boots without bending over.|boot puller
Bra extender|A little more room stopped the pinching in back.|My hooks join a matching row of eyes.|I add length to a bra band.
Magnetic clasp|Bring the two ends close enough and they snap together.|A hidden pull inside both halves does the work.|I hold a necklace closed without a tiny spring lever.|magnetic necklace clasp
Fitting room curtain|She called from behind me to ask if the fit was too tight.|My fabric gives shoppers privacy with a quick slide.|I close the opening of a store changing booth.|changing room curtain
Laundry mesh bag|She zipped the delicate ones inside and let them tumble.|My netting lets soap and water through.|I protect small garments in a washing machine.|delicates bag,mesh laundry bag
Shoe polish brush|He buffed both toes until he could see the light in them.|My horsehair bristles lift the shine from dried wax.|I polish leather shoes or boots.|shoe brush
Bowerbird|He spent all morning decorating the place before she came by.|Blue objects can make his display more appealing.|I'm the bird that builds a courtship shelter from sticks.
Anglerfish|She lured a hungry visitor close with one bright little dangling thing.|My lure shines in the dark sea.|I'm the deep-sea fish with a glowing bait above its mouth.
Frigatebird|He inflated the red thing at his throat to get her attention.|It forms a bright pouch during courtship.|I'm a long-winged seabird whose males display a red throat sac.|frigate bird
Sea star|Forget one strong stomach. I can put mine outside my body.|I open shellfish with rows of tiny tube feet.|I'm a usually five-armed marine echinoderm.|starfish
Hermit crab|I tried on several abandoned shells until one felt roomy enough.|My soft abdomen coils into my borrowed home.|I'm the crab that carries a snail shell for protection.
Glowworm|My behind glows after dark to attract attention.|Some species hang sticky threads beneath their lights.|I'm a luminous insect larva often found in damp caves.|glow worm
Garden slug|I don't need a hard shell to leave a wet trail all night.|I eat tender leaves while the garden is dark.|I'm the shell-less mollusk that leaves slime on your lettuce.|slug
Walrus|I flaunt two long ivory points right under my mustache.|I use them to haul myself out onto ice.|I'm the large Arctic seal relative with tusks.
Flamingo|We did a synchronized strut with necks held high.|Food pigments help make my feathers pink.|I'm the long-legged pink bird that often stands on one leg.
Bolas spider|She swung a sticky bead to snag a visitor she'd fooled with a scent.|The bead hangs on a silk line.|I'm a spider that catches moths with a weighted thread.
Clutch pedal|Ease off me too quickly and he'll lurch forward.|I temporarily disconnect the engine from the drive wheels.|I'm the left pedal in a manual-transmission car.|clutch
Grease gun|Pump my handle to push a little lubricant into the tight spot.|My fitting snaps onto the end of a tiny valve.|I grease automotive joints through their service fittings.
Convertible top|She put it down before we took the long way home.|Rain can make me go right back up again.|I'm the folding roof of an open-air car.|soft top
Radiator cap|Never twist me off when there's still hot pressure inside.|My spring helps maintain pressure in a cooling system.|I seal a car radiator at its fill opening.
Dashboard suction mount|Warm the glass before pressing me hard against it.|My hinged arm lets you turn the holder toward the driver.|I attach a phone to a car windshield using a vacuum cup.|windshield phone mount
Hotel privacy sign|We hung it on the doorknob and asked to be left alone all morning.|Housekeeping reads me from the hallway.|I tell hotel staff not to disturb the room.|do not disturb sign
Sleeper train berth|Rattle past the villages while lying down with the curtain drawn.|The top one often folds away when it isn't in use.|I'm a bed on an overnight railway carriage.|train berth,bunk
Travel clothesline|String me across the bathroom so everyone can air the damp stuff.|Some of us twist two elastic cords to pinch the fabric.|I hang clothes to dry on a trip.|portable clothesline
Tent vestibule|Leave your muddy things right outside the sleeping area.|I'm sheltered by the rainfly and usually have no inner floor.|I'm the covered entrance to a camping tent.|vestibule
Sleeping bag compression sack|Sit on me if you want to make the whole thing smaller.|Tighten my straps after the puffy bundle goes inside.|I shrink a sleeping bag for packing into a backpack.|compression sack
Tidal bore|Everybody waited downstream for the big surge to come up the river.|A rising tide pushes a wave against the current.|I'm a wave of seawater that rushes into a narrow estuary.
Geode|The plain one cracked open to reveal a whole inner sparkle.|Crystals grew along the walls of my hollow center.|I'm the rock that hides a crystal-lined cavity.
Stalagmite|It took ages for that wet little mound to stand tall.|Minerals were left every time a drop landed.|I'm a cave formation that grows up from the floor.
Sand dollar|A five-pointed pattern shows where delicate parts used to move.|I turn pale after washing ashore and drying.|I'm a flat, round relative of the sea urchin often found on beaches.
Aurora|The show started when the charged visitors hit the right patch of sky.|Colored curtains rippled above the polar region.|I'm the northern or southern lights.|northern lights,polar lights,aurora borealis,aurora australis
Beard trimmer|She asked him to take a little off before he came any closer.|Change my guard for a different length.|I cut facial hair evenly with moving blades.
Curling iron|She wrapped long strands around my hot barrel and waited.|A clamp may hold the ends against me.|I style hair into curls by heating it.|curling wand,hair curler
Cuticle pusher|Soak first, then nudge it back with a gentle touch.|My rounded tip works close to the base of each nail.|I push back the thin skin at the base of a fingernail.
Foot file|Don't go too hard or the good rubbing turns unpleasant.|My rough pad wears down thick dry skin.|I smooth calluses on heels.|pedicure file,callus file
Roll-on deodorant|She rolled my little ball back and forth before getting dressed.|My ball picks up liquid inside a capped bottle.|I apply deodorant to the underarm with a rolling applicator.|roll on
`;
const categories = ["Household objects", "Kitchen", "Gardening", "Office supplies", "Technology", "Sports", "Clothing", "Animals", "Vehicles", "Travel", "Nature", "Personal care"];
const specializedAnswers = new Set([
  "Citrus reamer", "Garden dibber", "Rooting hormone", "Peat pellet", "Fiddler crab",
  "Drip irrigation emitter", "Fiber optic connector", "Thermal paste", "Lacrosse pocket",
  "Bowerbird", "Frigatebird", "Bolas spider", "Tidal bore",
]);
const ends = [7, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 100];
function parse(source: string, rating: Rating, prefix: string): Riddle[] {
  return source.trim().split("\n").filter(Boolean).map((line, index) => {
    const [answer, first, second, third, aliases = ""] = line.split("|");
    return {
      id: prefix + "-" + String(index + 1).padStart(3, "0"),
      rating, answer, clues: [first, second, third],
      aliases: aliases.split(",").filter(Boolean),
      category: categories[ends.findIndex(end => index < end)],
      difficulty: specializedAnswers.has(answer) ? "Challenging" : "Standard", active: true, version: 1,
    };
  });
}
export const riddles = [...parse(family, "Family Friendly", "family"), ...parse(cheeky, "Cheeky", "cheeky"), ...parse(adults, "Adults Only", "adult")];
