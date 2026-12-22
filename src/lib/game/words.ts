// The words guests carry, by how big the guest is: short for crows, middling for monkeys, long for
// boars. Village, field, forest, weather and kitchen words, with every first letter well stocked so
// a chain can nearly always go on.

/** The guests who carry a word of their own. */
export type WordKind = 'crow' | 'monkey' | 'boar';

const list = (text: string) => text.trim().split(/\s+/);

export const WORDS: Record<WordKind, string[]> = {
	crow: list(`
    acorn acre alley almond amber angle ankle ant apple april apron arch arm arrow ash aunt autumn awake axe
    bake balm bark barn basil basin bat bath bay beach bead beak bean bear bee beet bell belt bench berry bird bloom boat bone book boot bowl branch brave bread breeze brick bridge brook broom brush bud bug bulb bush
    cabin cake calf calm candy cane canoe cape carp cart carve cave chalk charm cheek chest chew chick chili chime clap claw clay cliff climb cloak cloth cloud clove coal coast coat cocoa coil comb cook coral cord cork corn cove crab crane creek crop crow crumb cup curl curry
    daisy dance dawn deep deer den dew dig dish dive dock dog door dough dove dragon draw dream drift drink drip drum dry duck dune dusk dust
    eager ear early earth east easy ebony echo edge eel egg eight elbow elder elm empty end enjoy enter ever exit extra eye
    fable face fair fall fan farm fawn feast feet fern fetch field fig finch fire firm fish flame flap flax float flock flood flour flower flute foal fog foot fork fowl fox frog frost fruit full fur
    gale game garlic gate gentle ghost giant gift girl glad glass gleam glide glow glue goat gold gong goose gourd grain grape grass gravy green grin grove grow guava guest guide gull
    hail hair hall hand happy hare harp hat hatch hawk hay hazel hearth heat hedge heel helm hen herb herd heron hill hive hoe home honey hoof hook hop horn horse house hug hum husk hut
    ice idea idle inch ink inn insect iris iron island itch ivory ivy
    jackal jam jar jaw jelly jetty jewel join joke jolly joy jug juice july jump june jungle
    kapok kayak keel keen keep kelp kettle key kid kiln kind king kiss kite kitten knead knee knife knit knock knot koala
    ladle lake lamb lamp land lane large lark lash latch late laugh lawn lazy leaf leap leek leg lemon lend lick lid lift light lily lime linen lion lip little lizard load loaf log long loom loop lotus loud love low luck lunch
    magpie maize mane mango map maple march marsh mask mast mat meadow meal melon mend merry milk mill mint mist mole month moon moss moth mouse mouth mud mug mule music
    nail name nap narrow navy near neat neck nectar needle nephew nest net never new newt next nibble nice niece night nine noble nod noise noon north nose note nut nutmeg
    oak oar oasis oat ocean odd offer often oil okra old olive one onion open orange order otter oval oven over owl own ox oyster
    paddle page paint pair palm pan paper park paste patch path paw pea peach pear pearl peat pebble peel pen perch petal piano pie pig pillow pine pink pipe plank plant plate plow plum pocket pod pond pony porch port post pot pouch pour prawn proud puddle pulp pump pupil purse
    quack quail quaint queen quick quiet quill quilt quite quiver
    rabbit rack radish raft rain rake ram ranch raw reach ready reed reef rest ribbon rice rich ride ridge ring ripe rise river road roast robe robin rock roof room root rope rose round row rust
    sack sage sail salad salt sand sap sash sauce scarf sea seal seed seven shade shark shawl sheep shelf shell shine ship shoe shore shrimp sieve silk silver sing six skin skip sky sleep sleet slope slow smoke snail snake snow soap soft soil song soup south spade spark spice spoon spring sprout square squid stairs star steam stem step stew stick stone stool storm story stove straw stream street string sugar sun swamp swan sweep sweet swim swing
    table tail tale tall tame tart taste tea teak ten tent thatch thorn thread three throat thumb tide tiger tile till tin tiny toad toast tofu tomato tooth torch towel town toy trail tray tree trek trout trunk tuna tune turnip turtle twig twin two
    ugly unable uncle under uneven unfold unit unlock until untie uphill upon upper urchin urge urn use useful usual
    valley valve vase vast veal veil velvet verse very vest view vine violet violin visit vivid voice vow
    wade wagon wait wake walk wall walnut wand warm wash wasp water wave wax weave web weed week well west wet whale wheat wheel whisk white wide wild wind wine wing winter wise wish wood wool word world worm wrap wren wrist
    yacht yak yam yard yarn yawn year yeast yell yellow yelp yes yet yield yogurt yolk young
    zebra zest zigzag zone zoom`),
	monkey: list(`
    acrobat address advice afternoon airborne almanac although amazing ancestor anchovy anthill antique anybody apricot armchair armful arrival asleep attic avenue avocado
    balcony balloon bamboo banana barefoot basket beehive beeswax beetle bellows blanket blossom blueberry bonfire bookshelf bouquet boulder bramble breakfast brother bucket buffalo bullfrog butter buttercup butterfly button
    cabbage calabash camphor canary candle canyon caramel caravan cardamom carpenter carpet carrot cascade cashew catfish cauldron ceiling chicken chimney cicada cinnamon citrus clearing coconut compass copper coriander cottage cotton courtyard cricket crocodile cucumber cupboard curtain cushion custard
    dancing daybreak daylight december delight dewdrop diamond dinner distant dolphin donkey doorbell doorstep doorway dragonfly drizzle drummer dugout dumpling durian dwelling
    eagle earthworm eastern eastward eggplant eggshell elephant eleven embrace ember emerald engine enormous envelope errand estuary eventide evergreen everyone example explore eyebrow eyelash
    fabric factory falcon family farmer farmland favorite feather february fennel ferry festival fiddle fifteen firefly fireside fisherman fishnet flamingo footpath footstep forest fortune fountain fourteen fragrant freckle friend friendly
    galloping garden gardener garland garment gathering gazelle gecko geranium ginger giraffe glimmer glowworm goldfish goodnight gooseberry gosling granary grandpa granny grapevine grassland gravel guardian guitar gumboot
    hallway hammer hammock handful harbor harvest hatchling haystack hazelnut heavy hedgehog helpful herbal hibiscus hillside hollow homemade homeward honeybee horizon hornbill hornet household hummingbird hundred hungry
    icicle igloo iguana imagine indigo inkwell insight instead invite inward ironwood islander
    jackfruit janitor january jellyfish jigsaw journey jubilee juggler juicy jumble juniper
    kernel kerosene keyhole kindle kindness kingdom kingfish kitchen kneecap knitting knuckle
    lacquer ladder ladybug lagoon landmark lantern laundry leather lemongrass lemonade leopard lettuce library lighthouse limestone lingering listen lobster longboat longhouse lookout lullaby lychee
    macaw magnolia mahogany mandarin mangrove marble marigold market meander medicine melody mermaid midday midnight millet minnow monkey monsoon moonbeam moonrise morning mosquito mother mountain mudskipper mulberry mushroom mustard
    nursery napkin narrator naughty neighbor nestling network nightfall nightjar nineteen nocturnal noodle normal northern notebook nothing november number nutshell
    oatmeal obvious october octopus oilcloth ointment onward opening orangutan orchid ordinary osprey ostrich otherwise outdoors outside overcoat overhead
    paddock pancake pandan pangolin papaya parade parasol parrot parsley passage patient peanut peacock pebbly pelican pepper pheasant picnic pigeon pigtail pillar pineapple platter plentiful pomelo poplar porcupine porridge pottery puppet pumpkin puzzle python
    quarrel quarter quartet question quickly quicksand quietly quilting quince
    raccoon radiant rafter rainbow raincoat raindrop raisin rambutan raspberry rattan ravine recipe reindeer relative rhythm riddle ripple riverbed riverside roadside rooster rosebud rosemary rowboat rowing
    saddle saffron sandal sandbar sapling sapphire saucepan scallion schooner seagull seashell seaweed september sesame seventeen shadow shallot shelter shepherd shoulder shovel shuttle sickle silkworm sister sixteen skillet skylark slipper slumber snapper snowfall snuggle sparrow spinach spindle squirrel starfish starling steamer stepping stilts stonefish strawberry summer sunbeam sundial sunflower sunrise sunset supper surprise swallow
    tadpole tailor tamarind tangerine tapestry tassel teapot temple tender terrace thicket thimble thirsty thirteen thistle thousand thunder thursday tidepool timber together tomorrow tortoise toucan traveler treasure treetop trellis triangle trumpet tuesday tugboat turban turmeric twelve twenty twilight
    umbrella underfoot unhurried unicorn unknown unripe unusual unwind upland upright upstairs upstream upward utensil
    vanilla vanish vegetable velvety veranda vibrant villager vinegar visitor voyage vulture
    waffle wagtail wallaby wallet wandering warbler warmth washtub wasabi waterfall waterfowl watermelon waterside weather weaver wednesday weekend welcome western whisker whisper whistle wicker wildflower willow window windmill windy wisdom wishbone woodland woodpecker workshop
    yearling yearly yellowish yesterday yodeling yonder yourself youthful
    zeppelin zucchini`),
	boar: list(`
    adventurous afterglow aftertaste alongside alphabetical anniversary announcement apprentice astonishing atmosphere
    backwater beachcomber bedraggled bittersweet blacksmith boardwalk bougainvillea breadfruit breathtaking brotherhood butterflies
    campground candlelight cantaloupe caretaker caterpillar celebration ceremonial chameleon chandelier chrysanthemum clockwork cloudburst cobblestone comfortable constellation cornfield countryside crossroads
    daydreaming delicious dependable disappearing dragonfruit driftwood downstream dressmaker
    earthenware earthquake elderberry electricity embroidery encyclopedia enchantment entertainer evaporating eventually everlasting everything everywhere exceptional expedition extraordinary
    fairytale farmhouse fermenting fingerprint firecracker fireplace firewood fisherfolk flourishing footbridge forgetful fortunate freshwater friendship frangipani
    gentleness gingerbread glittering goldsmith goosebumps grandchildren grandfather grandmother grasshopper greenhouse groundskeeper
    handkerchief handwriting headstrong heartbeat hibernating homecoming honeycomb honeysuckle housekeeper hospitality
    imagination improvising independent ingredients inheritance instrument interesting invisible irrigation
    jackrabbit journeying
    kaleidoscope kettledrum kingfisher knowledge
    lamplighter lanternlight leatherback lighthearted lightning longshore luminous
    marketplace marshmallow mathematics melancholy merrymaking midsummer moonlight mountainside musicians mysterious
    necklaces neighborhood nevertheless nightingale nightwatchman northward nourishing
    observatory occasionally oceangoing orchestra ornamental outstretched overflowing overgrown overnight
    painstaking paperweight passionfruit patchwork peppercorn percussion persimmon photograph pomegranate pumpkinseed
    quadruple quarterdeck quicksilver
    rainforest rainstorm remarkable remembering resourceful rhinoceros riverbank roundabout rooftops
    sandcastle scarecrow schoolhouse seedlings shipwright shopkeeper silhouette silversmith snowflake somersault sorcerer spellbound springtime starlight storyteller stonecutter sugarcane summertime sunflowers sweetheart
    tablecloth tambourine tenderness thankfulness threshing thunderstorm tournament traditional tranquility treetops tumbledown
    ultramarine underbrush underground understand unexpected unforgettable upbringing
    vegetation ventriloquist vineyards volunteer voyaging
    wanderer watchtower waterlily watermill waterproof waterwheel weathervane wheelbarrow whispering wilderness windowsill wonderful woodcarver woodsmoke woodwind
    yellowhammer yellowtail yesteryear youngster
    zookeeper`)
};
