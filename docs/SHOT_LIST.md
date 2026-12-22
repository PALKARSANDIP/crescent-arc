# Shot list: the villa tour

**Written:** 2026-12-19, from the user's sample videos and answers.

The home page opens like a luxury property site: a drone circles one villa, flies in through its arched front door, walks through every room, and ends at a crescent-shaped pool. Then the visitor drags a slider to turn the villa from day to night. After that come the studio's own sections, which stay as they are.

The villa is fictional. It is the studio's showcase project, so the interiors carry the studio's palette: Udaipur green marble, Makrana white marble and walnut. On the site every picture in the tour is marked **render**, because none of it is built.

## How to work

1. **Go step by step.** Make Step 1, send it, and wait for approval before Step 2. Every later picture copies the approved ones. If the first one changes, everything after it has to be made again.
2. **Make each picture 4 or 5 times and keep the one that looks most like a real photograph.** Send only that one.
3. **Attach the approved pictures** wherever a prompt says "attached". This keeps the house the same in every shot.
4. **Size:** images 16:9, as large as the tool allows (at least 1920 px wide). Videos 16:9, 1080p or more, 24 or 30 fps, with no music, no text and no watermark.
5. **Video tool:** use one that takes a *first frame* and a *last frame* (for example Kling, Higgsfield, or Google Veo in Flow). Gemini is good for the stills.
6. **Do not send files through WhatsApp.** It compresses them. Copy the original files into these folders, with the names below:
   - images: `media/raw/images/renders/villa/`
   - videos: `media/raw/videos/renders/villa/`

## Step 1. The villa from outside

### V01-front.png: the master photograph

Everything else is matched to this one. Spend the most time on it.

```
Create one 16:9 image. Do not describe it, just make the picture.
The house is a two-storey modern tropical villa on the Alibaug seafront near Mumbai, India, on a large plot facing the Arabian Sea to the west. White lime-plaster walls, long flat roof slabs with deep overhangs, warm teak louvres and teak soffits, floor-to-ceiling glass in slim dark-bronze frames. The front entrance is a tall arched opening, about five metres high, with a carved stone jali screen in a crescent-moon pattern beside it. A wide lawn with old coconut palms and frangipani trees runs from the house to a low laterite sea wall. On the sea side of the lawn is a crescent-shaped infinity pool, curved like a quarter moon, edged in pale Makrana marble, its far edge spilling towards the sea. Gravel drive, laterite garden walls, a little bougainvillea.
Photographed from a drone about 25 metres up and 60 metres away, looking at the front and the sea side of the villa at a three-quarter angle, at about 10 in the morning on a clear, slightly hazy winter day. The whole villa, the pool, the lawn and a strip of sea are in the frame, with open sky above.
It must look like a real photograph by an architectural photographer, not a 3D render: full-frame camera, natural lens, straight verticals, natural light, believable exposure with some areas in shadow, muted natural colours, small signs of real life. No HDR look, no glow, no lens flare, no orange-and-teal grading, no plastic smoothness. No people. No text, no logos, no watermark. Keep the villa in the middle third of the frame, because the picture will also be cropped for a tall phone screen.
```

### V04-sea.png: the same villa, seen from the sea

Attach V01. This is where the film starts.

```
Create one 16:9 image. Do not describe it, just make the picture.
The attached photograph of this villa is approved. Make a new photograph of the same villa, with exactly the same architecture, materials, palms, pool and garden.
Photographed from a drone about 15 metres above the sea, 80 metres offshore, looking straight back at the villa's sea side. In front: calm grey-green water and the low laterite sea wall. Behind it the lawn, the crescent-shaped infinity pool in the middle of the frame, and the villa with its wall of glass. Same clear, slightly hazy morning light as the attached photograph.
It must look like a real photograph by an architectural photographer, not a 3D render: full-frame camera, natural lens, straight verticals, natural light, muted natural colours. No HDR look, no glow, no lens flare, no orange-and-teal grading. No people. No text, no logos, no watermark. Keep the villa and the pool in the middle third of the frame.
```

## Step 2. The living room, which sets the style inside

### V10-living.png

Attach V01 and V04.

```
Create one 16:9 image. Do not describe it, just make the picture.
The attached photographs show the approved villa from outside. Now photograph its double-height living room, so that it is clearly the same house.
The interiors are by an Indian interior design studio and use one palette in every room: Makrana white marble floors, feature walls of polished Udaipur green marble with soft white veins, walnut veneer joinery with fine vertical fluting, thin brass inlay lines, warm hidden linear lighting in ceilings and shelves, cream lime-plaster walls, linen curtains, low and well-made furniture in natural fabrics, a few brass and stone objects, indoor plants. Arched openings between rooms echo the arched front door.
Camera at eye level in a corner, looking across the room to a wall of tall glass doors standing open to the lawn, the crescent pool and the sea. On the left, a full-height wall of book-matched Udaipur green marble with a low walnut console. A deep linen sofa, two curved armchairs in rust wool, a round travertine coffee table with two books and a brass bowl. Late morning light from the sea side. Lived in but immaculate.
It must look like a real photograph by an interior photographer, not a 3D render: full-frame camera, 24 mm lens, straight verticals, natural light, believable exposure, muted natural colours. No HDR look, no glow, no lens flare, no orange-and-teal grading, no plastic smoothness. No people. No text, no logos, no watermark. Keep the main subject in the middle third of the frame.
```

## Step 3. Every other room, the pool and the cutaway

Attach **V01 and V10** to every prompt in this step, and start each one with this paragraph:

```
Create one 16:9 image. Do not describe it, just make the picture.
The attached photographs show an approved villa and its living room. Photograph another part of the same villa, with exactly the same materials, colours and style: Makrana white marble floors, polished Udaipur green marble feature walls with soft white veins, fluted walnut veneer joinery, thin brass inlay lines, warm hidden linear lighting, cream lime plaster, linen, arched openings between rooms. Late morning light. It must look like a real photograph by an interior photographer, not a 3D render: full-frame camera, natural lens, straight verticals, believable exposure, muted natural colours. No HDR look, no glow, no lens flare, no plastic smoothness. No text, no logos, no watermark. Keep the main subject in the middle third of the frame.
```

Then add the line for the shot:

| File | Add this |
|---|---|
| `V11-foyer.png` | `The entrance foyer, seen from just inside the arched front door. The crescent-pattern stone jali casts patterned sunlight across the white marble floor. A round brass-framed mirror above a fluted walnut console with a stone vase of white flowers. Ahead, a second arched opening leads into the living room, with a glimpse of its green marble wall. No people.` |
| `V12-dining.png` | `The dining room and open kitchen. A long walnut dining table for eight under a slim brass linear pendant. Behind it a kitchen island in Udaipur green marble with three stools, fluted walnut tall units, a window over the sink looking at the palms. Fruit in a bowl, a jug of water. No people.` |
| `V13-mandir.png` | `A small prayer room off the living room. A carved white marble mandir unit set into a fluted walnut wall, a backlit carved jali panel with a crescent pattern above it, small brass diya lamps, fresh marigold flowers, a low cushion on the floor. Calm and softly lit. No people.` |
| `V14-bedroom.png` | `The main bedroom upstairs, facing the sea. A low walnut bed with white linen and a rust throw, the headboard wall in fluted walnut with warm hidden lighting, a curved reading chair by tall glass doors that open to a balcony with a view of the palms and the sea. No people.` |
| `V15-bath.png` | `The main bathroom. Walls of polished Udaipur green marble, a freestanding white stone bathtub under a wide window with palms outside, a double vanity in walnut with brass taps and a round mirror, a walk-in shower behind clear glass. Folded towels, a plant. No people.` |
| `V16-kids.png` | `A child's bedroom in the same house, playful but in the same palette: a reading nook built into an arched alcove with cushions, a soft cloud-shaped cove in the ceiling with hidden lighting, a walnut study desk by the window, a few toys and books, pale sage linen. No people.` |
| `V20-pool.png` | `The crescent-shaped infinity pool on the sea-facing lawn, seen from the shaded teak deck beside the house in warm late-afternoon light. The pool curves like a quarter moon, edged in pale Makrana marble, its far edge meeting the sea. Three women in their late twenties and thirties relax naturally, not posing and not looking at the camera: one sits on the pool edge with her feet in the water, one leans on the infinity edge looking out to sea, one reads on a teak lounger in a linen cover-up. Elegant, modest resort swimwear. They are seen at a distance; the pool and the view are the subject.` |
| `V30-cutaway.png` | `A cutaway of the whole villa seen from high above at a slight angle, like an architect's model: the roof and the upper floor are removed so every ground-floor room is seen from above with its furniture: the foyer, living room, dining and kitchen, prayer room. Around the house the lawn, the palms, the crescent pool and the edge of the sea. Daylight, soft shadows. No people.` |

## Step 4. The same pictures at sunset and at night

These are for the day-and-night slider. Attach the one picture being changed, and use these prompts as they are. The camera, every wall, object and plant must stay exactly where they are, or the slider will jump.

| Make | From | Prompt |
|---|---|---|
| `V02-front-sunset.png` | V01 | Sunset (below) |
| `V03-front-night.png` | V01 | Night (below) |
| `V32-cutaway-sunset.png` | V30 | Sunset |
| `V33-cutaway-night.png` | V30 | Night |
| `V21-pool-night.png` (optional) | V20 | Night, and add: `The women have gone. Two towels are left on the lounger.` |

**Sunset:**

```
Edit the attached photograph. Keep the same 16:9 framing. The camera, every building, wall, window, object, plant and edge stays exactly where it is, at the same size. Do not redraw, move, add or remove anything. Change only the time of day and the light.
It is now golden hour, about twenty minutes before sunset. The sun is low over the sea, warm light rakes across the walls, shadows are long and soft, and the first interior lights have just come on.
```

**Night:**

```
Edit the attached photograph. Keep the same 16:9 framing. The camera, every building, wall, window, object, plant and edge stays exactly where it is, at the same size. Do not redraw, move, add or remove anything. Change only the time of day and the light.
It is now a clear night, about an hour after sunset. Deep blue sky. All the interior lights are on: warm hidden cove and linear lights, lit shelves and niches. The pool glows turquoise from underwater lights, garden uplights shine on the palm trunks, and the path across the lawn is softly lit.
```

## Step 5. The videos

Make these only after every still is approved. Each one is a single shot with a first frame and, where given, a last frame. Add this paragraph after each prompt:

```
One continuous shot from the first frame to the last frame. No cut, no dissolve, no fade, no morphing. The camera moves slowly at one constant speed on a smooth path, like a heavy cinema drone or gimbal, with no shake and no zoom. The building and furniture stay rigid: the same walls, windows and objects in every frame. Realistic natural colour, no added light effects. No text. No music and no voices.
```

| File | First frame | Last frame | Length | Prompt |
|---|---|---|---|---|
| `F1-orbit.mp4` | V04 | V01 | 10 s | `The drone circles slowly round the villa from the sea side to the front, keeping the villa in the middle of the frame and at the same height.` |
| `F2-arrive.mp4` | V01 | V11 | 8 s | `The drone descends slowly over the gravel drive and glides through the tall arched front door into the entrance foyer.` |
| `F3-foyer.mp4` | V11 | V10 | 5 s | `The camera walks forward through the second arched opening into the living room.` |
| `F4-to-pool.mp4` | V10 | V20 | 8 s | `The camera walks through the open glass doors, across the teak deck, and comes to rest looking along the crescent pool to the sea.` |
| `R12-dining.mp4` | V12 | none | 5 s | `The camera moves slowly along the dining table towards the kitchen island.` |
| `R13-mandir.mp4` | V13 | none | 5 s | `The camera moves slowly closer to the mandir. The diya flames flicker gently.` |
| `R14-bedroom.mp4` | V14 | none | 5 s | `The camera moves slowly towards the glass doors and the sea. The curtains stir in the breeze.` |
| `R15-bath.mp4` | V15 | none | 5 s | `The camera slides slowly sideways past the bathtub towards the window.` |
| `R16-kids.mp4` | V16 | none | 5 s | `The camera moves slowly towards the reading nook.` |
| `R20-pool.mp4` | V20 | none | 6 s | `The camera is almost still, drifting very slightly. The water ripples, the palm leaves move in the breeze, and the women move naturally: the one on the edge swings her feet in the water, the one at the infinity edge turns her head towards the sea.` |

If the tool cannot keep the villa steady through `F1-orbit`, make it as two halves: `V04` to a new still from the side, then that still to `V01`.

## Optional: room 360° views

For the "click a room, look around" feature in the samples. These need a tool that makes 360° panoramas (an equirectangular 2:1 picture). Gemini usually cannot.

- `P10-living-360.jpg`: the living room from its centre, matching V10.
- `P20-pool-360.jpg`: the pool deck, matching V20, without people.

If these are not available, the site pans across a wide picture instead.

## On the site

| Section | Uses |
|---|---|
| Drone round the villa (scroll) | F1 |
| Flying in through the arch (scroll) | F2, F3 |
| Room by room (scroll, one room per screen) | V10 to V16, R12 to R16 |
| The crescent pool (scroll) | F4, R20 |
| Day and night (slider, by hand) | V30, V32, V33, then V01, V02, V03 |
| Click a room on the cutaway | V10 to V16, or P10 and P20 |
| Then the studio's existing sections | unchanged |
