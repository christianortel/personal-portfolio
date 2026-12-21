// The two endings belong to the resident, not to the buttons. Save only
// the chosen index, so a return visit never needs a visitor's raw message.
type Story = [question: string, first: [string, string], second: [string, string], secret: string];

const stories: Record<string, Story> = {
  Ava: [
    "Miles wants to frame the brass token. I could spend it on one last dance instead. You decide.",
    ["Frame it", "We hung the token above the till. Now people ask for a dance with their change."],
    [
      "One last dance",
      "We danced until the streetlights came on. Miles slipped the token back into my palm.",
    ],
    "I found a mint mark under the rim. My grandmother made those tokens.",
  ],
  Miles: [
    "Two items missing from Friday's budget: music and courage. Which do I find first?",
    ["Music first", "I hired Eli for a single song. He played it three times, on the house."],
    ["Courage first", "I asked Ava before I could do the math. She said yes before I finished."],
    "That stub was for seat 14. I still count fourteen steps before I turn.",
  ],
  Jules: [
    "My old map needs a second destination. Somewhere quiet or somewhere with a view?",
    ["Somewhere quiet", "I drew a route to the library. Dev calls it the silent level."],
    [
      "A view",
      "I marked a lookout over the bay. The route line runs off the page into the sunset.",
    ],
    "I never got lost on that first walk. I just wanted someone to walk back with.",
  ],
  Nico: [
    "Rematch tonight. Do I watch the last three seconds or go with tradition?",
    ["Eyes open", "I watched the clock hit zero. I lost a point but finally saw the fireworks."],
    ["Eyes shut", "Eyes shut again. Rae put the chair in the front row this time."],
    "I had a whole speech ready. It was just everyone's names, in the order they taught me to play.",
  ],
  Rae: [
    "I've found the silent footage. Should I dub it or let the captions do the talking?",
    ["Dub it", "I gave the chair a deep voice. Nico demanded an autograph."],
    ["Keep captions", "The captions got a standing ovation. Even Nico stood up."],
    "That one viewer was my dad. He thought the silence was an artistic choice.",
  ],
  Sam: [
    "Seven pieces again. Barry wants a shape this time. Strips or wedges?",
    ["Strips", "Seven strips fit in a jar. Barry called them portable weekdays."],
    ["Wedges", "Seven wedges made a wheel. Barry insisted we start with Sunday."],
    "I keep the old folding table set for two behind the kitchen. Best seats in the house.",
  ],
  Mina: [
    "The spare window is back. Sketch the view from outside or try drawing what's inside?",
    [
      "Sketch outside",
      "I drew the whole wall. The window lines up with a reflection in the bus shelter.",
    ],
    ["Imagine inside", "I drew a desk under the window. Tess added a cup of tea."],
    "Look closely at the glass in my first sketch. There's a little version of me waving back.",
  ],
  Eli: [
    "Kai wants a tune for the flowers. Three beats like a waltz, or four like a crossing signal?",
    ["Three beats", "We played it in three. Even the stems seemed to sway on the downbeat."],
    ["Four beats", "Four beats worked. The whole queue crossed in time with the chorus."],
    "I still put a chair behind the curtain for Kai. That's where the applause started.",
  ],
  Jo: [
    "One parcel spot left on my rack. A bell for Luca or a timer for Sam?",
    [
      "A bell",
      "Luca rang that bell every block back from the quay. No need for a tracking number.",
    ],
    ["A timer", "Sam set the timer for 112 seconds. I had just enough time to get back for toast."],
    "I knew what was ticking. Luca was having so much fun I kept quiet.",
  ],
  Dev: [
    "I've got the old switch out. Fix the doorbell or give it a place in the cabinet?",
    ["Fix it", "The neighbors left a thank-you note. I found it taped to the start button."],
    [
      "Keep the chime",
      "I wired a tiny local chime into the cabinet. No more surprise visitors three streets over.",
    ],
    "The spare screw lives in my pocket. I carry it for luck.",
  ],
  Tess: [
    "One entry left in the log. Eleven windows, or twelve?",
    ["Eleven", "I wrote eleven in ink. Mina added a twelfth in pencil just in case."],
    [
      "Twelve",
      "Logged twelve. I counted again at dawn and found the extra one reflected in the glass.",
    ],
    "I leave a thermos at the gate now. Two cups, even when the last bus runs on time.",
  ],
  Kai: [
    "Eli's back on stage. A vase of lilies again or a trail of petals to the curtain?",
    ["Lilies again", "I filled the old vase. Eli played that first encore without being asked."],
    [
      "A petal trail",
      "Everyone followed the petals backstage. Smallest, loudest audience we've ever had.",
    ],
    "I dried one flower from the first show. It's pressed in Eli's songbook.",
  ],
  Imani: [
    "Wednesday's puzzle is all blank squares. Should I start with the edges or find the center?",
    ["The edges", "I traced the border. A street map, with our lunch table marked in the corner."],
    ["The center", "The center square folded out into an invitation. Lunch, Wednesday, of course."],
    "I block out Wednesday lunch now. My calendar is less interesting. My week is better.",
  ],
  Otis: [
    "New clue for Imani. Hide it in the headline or in a footnote?",
    ["Headline", "She read the initials down the column before I could finish my coffee."],
    ["Footnote", "She found the clue at the bottom of the page and sent back a correction."],
    "I keep a folder of all her answers. It's thicker than the book of puzzles.",
  ],
  Bea: [
    "Vincent sent another painting. One word for the caption: quiet or quite?",
    ["Quiet", "I printed 'Quiet' under a picture of six trumpets. The letters started up again."],
    ["Quite", "I printed 'Quite' and left space after it. Readers sent in their own endings."],
    "That first correction was mine. The second 'quite' was the typesetter having fun.",
  ],
  Luca: [
    "Next trial: chase the post again or take the long way along the water?",
    ["Chase the post", "Jo beat me to the last corner. I owe the post office a very large lunch."],
    ["Long way", "No stopwatch, just the water. Jo rode the last stretch beside me."],
    "My first medal was a stamp. Jo stuck it on my helmet at the finish.",
  ],
  Noor: [
    "Max left me a tin cup with a rattle. Tighten the handle or turn it into an instrument?",
    ["Tighten it", "One turn and the rattle stopped. Max immediately found a second cup."],
    [
      "Make music",
      "We put it on the workbench with two spanners. Sounds like rush hour in miniature.",
    ],
    "I recorded that winter engine before selling the car. Max was half a note flat.",
  ],
  Max: [
    "New impression for Noor. Starting up on a cold morning or coasting downhill?",
    ["Cold start", "I got the cough just right. Noor came running with the jumper cables."],
    ["Downhill", "I whistled the wind part. Noor said I even got the loose mirror right."],
    "I practice in the empty garage after closing. The echo does the second engine.",
  ],
  "Captain Sal": [
    "The old tub needs a name. Six Feet or Return Ticket?",
    ["Six Feet", "Six Feet is painted on the bow. The lettering took up the entire boat."],
    ["Return Ticket", "Barry made a little flag for Return Ticket. It's a napkin, but it flies."],
    "I kept the plug from that tub. It's the only thing on board that's never been wet.",
  ],
  Barry: [
    "Tie vote in the league. Straight down the middle or corner to corner?",
    [
      "Straight down",
      "Two rectangles, perfectly legal. Sam served mine stacked, just to complicate matters.",
    ],
    ["Diagonal", "Triangles win. Sam cut seven of them and requested a geometry ruling."],
    "The league has a third member now. I put you down as the deciding vote.",
  ],
  Vincent: [
    "That little conductor needs a baton. A brush or a reed?",
    ["A brush", "I gave the conductor a brush. Now every downbeat paints a ripple."],
    ["A reed", "A reed from the quay did nicely. Bea spotted the conductor this time."],
    "I painted the whole band upside down first. The water turns it right side up.",
  ],
  "Coach Atlas": [
    "One space on the new board. Highest score or first attempt?",
    [
      "Highest score",
      "The top number went up in ink. Max spotted a crooked seven from across the room.",
    ],
    ["First attempt", "We wrote down a first attempt. By closing time we needed another board."],
    "My first score was a zero. Max remembered that one too, but left it for me to write.",
  ],
  "Max Power": [
    "Coach gave me the marker. Perfect sevens or the old crooked ones?",
    ["Perfect sevens", "I used a ruler. Coach asked who'd taken over the handwriting."],
    [
      "Crooked ones",
      "Every seven leans left. Coach took one look and handed me the permanent marker.",
    ],
    "The first number I memorized wasn't a score. It was the time Coach said to come back.",
  ],
  Dante: [
    "One bell, two possible cues. On the last beat or just after?",
    ["On the beat", "Right on the beat. The entire front row stood up together."],
    ["Just after", "I waited for silence. You could hear the bell all the way down the stairs."],
    "My first performance was a rehearsal. The audience came in early and nobody told me.",
  ],
  "Professor Reed": [
    "Where would you file Dante's note on the bell? Music or sport?",
    ["Under music", "It's in the music drawer. Someone borrowed it for a boxing class."],
    ["Under sport", "It's under sport. The percussion section put in a request immediately."],
    "I rang the bell in the first rehearsal. Dante wrote the note so I wouldn't have to guess again.",
  ],
  Nina: [
    "Another photo finish. Call it together or ask Gus for a second look?",
    ["Call a tie", "Two names, one breath. They crossed the line arm in arm on the victory lap."],
    [
      "Second look",
      "Gus found a clear frame. Both shoes touched the line at exactly the same time.",
    ],
    "I learned those three languages for three runners who trained together every morning.",
  ],
  Gus: [
    "Last frame on the roll. Focus on the line or the faces?",
    ["The line", "A sharp white line, two blurred shoes. Nina hung it next to the original."],
    [
      "The faces",
      "Both runners were laughing. Nina says that's the only picture that settled anything.",
    ],
    "I carry that blurry print inside the camera case. It was my first paid photograph.",
  ],
};

export function personalStory(name: string) {
  return Object.hasOwn(stories, name) ? stories[name] : undefined;
}
