export type PoseKey =
  | 'press' | 'chestPress' | 'bench' | 'fly' | 'lyingFly' | 'facePull' | 'bandFacePull' | 'pullApart' | 'pushup' | 'pike'
  | 'dip' | 'benchDip' | 'lateral' | 'frontRaise' | 'carry' | 'pullup' | 'latPulldown' | 'invertedRow'
  | 'hangingLegRaise' | 'row' | 'seatedRow' | 'bandRow' | 'bandPulldown' | 'supportedRow' | 'hinge' | 'curl'
  | 'bandCurl' | 'pushdown' | 'bandPushdown' | 'overhead'
  | 'skullcrusher' | 'squat' | 'wallSit' | 'thruster' | 'jumpSquat' | 'lunge' | 'sideLunge' | 'sumoSquat'
  | 'stepUp' | 'bridge' | 'hipThrust' | 'legCurl' | 'swing' | 'calf' | 'plank' | 'mountainClimber'
  | 'sidePlank' | 'crunch' | 'bicycleCrunch' | 'deadBug' | 'hollowHold' | 'chop' | 'legRaise' | 'run'
  | 'highKnees' | 'bike' | 'rower' | 'jack' | 'jumpRope' | 'shadowBox' | 'skaterHop' | 'cleanPress' | 'boxJump'
  | 'bandLateral' | 'burpee'
  | 'shrug' | 'hold' | 'birdDog';

export interface Guidance {
  pose: PoseKey | null;
  description: string;
  steps: string[];
}

// id -> [verified pose or null, description, steps separated by " | "]
const RAW: Record<string, [PoseKey | null, string, string]> = {
  bench_press: ['bench', 'The classic horizontal press for chest, front delts and triceps.', 'Lie on the bench with eyes under the bar, feet flat, shoulder blades pinched together | Unrack and hold the bar over your mid-chest with arms straight | Lower the bar under control to touch the lower chest, elbows about 45–60° from your torso | Press the bar back up to full lockout without bouncing or lifting your hips'],
  incline_bench: ['bench', 'A bench press on an incline that shifts emphasis to the upper chest.', 'Set the bench to roughly 30° and lie back with feet flat | Unrack the bar over your upper chest | Lower it to the top of the chest with control | Press back up until your arms are straight'],
  db_bench: ['bench', 'Dumbbell version of the bench press with a longer range of motion and independent arms.', 'Sit with dumbbells on your thighs, then lie back and kick them up to chest level | Press the weights up until your arms are straight above your chest | Lower slowly until your elbows are just below the bench | Press back up and keep the dumbbells balanced'],
  db_incline_press: ['bench', 'Dumbbell press on an incline bench for the upper chest.', 'Set the bench to about 30° and bring the dumbbells to shoulder level | Press up and slightly together until your arms are straight | Lower with control until you feel a stretch across the chest | Repeat without arching your lower back'],
  db_fly: ['lyingFly', 'An isolation move that stretches and squeezes the chest.', 'Lie on a bench with dumbbells above your chest, palms facing each other | With a slight bend in the elbows, open your arms wide in an arc | Stop when you feel a deep chest stretch | Squeeze the chest to bring the weights back together over your chest'],
  floor_press: ['bench', 'A dumbbell press from the floor, great when you have no bench.', 'Lie on the floor with knees bent and dumbbells over your chest | Lower until your upper arms lightly touch the floor | Pause briefly without relaxing | Press back up to straight arms'],
  cable_fly: ['fly', 'Constant-tension chest isolation using a cable machine.', 'Stand between two cable handles set at chest height, one foot slightly forward | Start with arms open and a soft bend in the elbows | Bring the handles together in front of your chest in a hugging arc | Return slowly to the stretched position'],
  pushup: ['pushup', 'A fundamental bodyweight push for chest, shoulders and triceps.', 'Start in a high plank, hands just wider than your shoulders, body in one straight line | Lower your chest toward the floor, elbows about 45° from your body | Stop just above the floor | Press back up to straight arms without sagging your hips'],
  incline_pushup: ['pushup', 'An easier push-up with hands raised on a bench or sturdy surface.', 'Place your hands on a stable raised surface, body in a straight line | Lower your chest toward the edge | Press back up to straight arms | Lower the surface height to make it harder'],
  band_chest_press: ['chestPress', 'Chest press using a resistance band anchored behind you.', 'Anchor the band behind you at chest height and hold the ends at your chest | Step forward for tension in a staggered stance | Press both hands straight forward until your arms are straight | Return slowly to the start'],
  dip: ['dip', 'A bodyweight press that works the lower chest and triceps.', 'Support yourself on parallel bars with straight arms, leaning slightly forward | Lower until your upper arms are about parallel to the floor | Keep the elbows pointing back | Press up to full extension'],
  ohp: ['press', 'A standing barbell press that builds the shoulders and upper body strength.', 'Hold the bar at your collarbone with hands just outside your shoulders | Brace your abs and squeeze your glutes | Press the bar straight up, moving your head slightly back then through | Lock out overhead and lower the bar back to your collarbone'],
  db_shoulder_press: ['press', 'A dumbbell press overhead for all three delt heads.', 'Hold dumbbells at shoulder height, palms forward | Brace your core and press the weights up until your arms are straight | Lower slowly back to shoulder level | Keep your ribs down and avoid arching your back'],
  lateral_raise: ['lateral', 'Isolation for the side delts that builds shoulder width.', 'Stand tall with dumbbells at your sides, a slight bend in the elbows | Raise your arms out to the sides to shoulder height | Pause briefly, leading with the elbows | Lower slowly under control'],
  front_raise: ['frontRaise', 'Isolation for the front delts.', 'Stand with weights in front of your thighs | Raise your arms straight in front of you to shoulder height | Pause at the top | Lower slowly without swinging your body'],
  rear_delt_fly: [null, 'Targets the rear delts and upper back.', 'Hinge forward at the hips with a flat back, dumbbells hanging below you | With a slight elbow bend, raise your arms out to the sides | Squeeze your shoulder blades at the top | Lower slowly'],
  face_pull: ['facePull', 'Cable pull that strengthens the rear delts and the muscles that support your shoulders.', 'Set a rope at upper-chest height and step back for tension | Pull the rope toward your face, splitting the ends apart | Squeeze your shoulder blades with elbows high | Return slowly to straight arms'],
  band_face_pull: ['bandFacePull', 'Band version of the face pull for rear delts and posture.', 'Anchor a band at head height and grip the ends | Step back until the band is taut | Pull toward your face, elbows high and wide | Squeeze, then return slowly'],
  band_lateral_raise: ['bandLateral', 'Side delt raise with a resistance band.', 'Stand on the band and hold the ends at your sides | Raise your arms out to shoulder height | Pause at the top | Lower under control'],
  pike_pushup: ['pike', 'A bodyweight push-up variation that loads the shoulders.', 'Start in a downward-dog shape with hips high, hands shoulder-width apart | Bend your elbows to lower the top of your head toward the floor | Keep your hips high | Press back up to straight arms'],
  arnold_press: ['press', 'A rotating dumbbell press that works the delts through a long range.', 'Hold dumbbells in front of your chest with palms facing you | Press up while rotating your palms to face forward | Finish with straight arms overhead | Reverse the rotation as you lower back down'],
  shrug: ['shrug', 'Builds the upper traps.', 'Stand tall holding dumbbells at your sides | Lift your shoulders straight up toward your ears | Pause at the top | Lower slowly; do not roll the shoulders'],
  barbell_shrug: ['shrug', 'Heavier shrug using a barbell.', 'Hold the bar at thigh height with an overhand grip | Shrug your shoulders straight up | Hold briefly at the top | Lower under control'],
  pullup: ['pullup', 'The benchmark bodyweight pull for lats and upper back.', 'Hang from a bar with an overhand grip a little wider than your shoulders | Pull your shoulder blades down, then pull your chest toward the bar | Get your chin above the bar | Lower slowly to a full hang'],
  chinup: ['pullup', 'A palms-facing-you pull-up that adds more biceps.', 'Hang from a bar with an underhand, shoulder-width grip | Pull your chest to the bar, driving the elbows down | Clear your chin over the bar | Lower with control to straight arms'],
  lat_pulldown: ['latPulldown', 'Machine pull that builds the lats, a stepping stone to pull-ups.', 'Sit with your thighs under the pad and grab the bar wider than your shoulders | Lean back slightly and pull the bar to your upper chest | Squeeze your lats and keep elbows down | Let the bar rise slowly to full stretch'],
  barbell_row: ['row', 'A heavy horizontal pull for the whole back.', 'Hinge forward until your torso is about 45° with a flat back, bar hanging | Pull the bar toward your lower ribs | Squeeze your shoulder blades together | Lower under control'],
  db_row: ['row', 'Single-arm dumbbell row for lats and upper back.', 'Place one hand and knee on a bench and hold a dumbbell with the other arm | Pull the weight toward your hip, elbow close to your body | Squeeze at the top | Lower to a full stretch, then switch sides'],
  chest_supported_row: ['supportedRow', 'Row with your chest on an incline bench to remove lower back strain.', 'Lie chest-down on an incline bench with dumbbells hanging | Row the weights up toward your ribs | Squeeze your shoulder blades together | Lower slowly'],
  cable_row: ['seatedRow', 'Seated cable row for the mid-back.', 'Sit with feet braced and a slight knee bend, holding the handle with straight arms | Pull the handle to your stomach, keeping your torso upright | Squeeze the shoulder blades together | Return slowly to a full stretch'],
  band_row: ['bandRow', 'Resistance-band row for back muscles.', 'Anchor a band in front of you at chest height and hold the ends | Pull your hands to your ribs, elbows close | Squeeze the shoulder blades | Return slowly'],
  band_pulldown: ['bandPulldown', 'Band pulldown that mimics a lat pulldown.', 'Anchor a band overhead and kneel or stand facing it | Pull your elbows down toward your ribs | Squeeze your lats | Let the band pull your arms back up under control'],
  inverted_row: ['invertedRow', 'Bodyweight row under a bar or sturdy table.', 'Lie under a bar and grip it with straight arms, body in a straight line | Pull your chest up to the bar | Squeeze your shoulder blades | Lower slowly to straight arms'],
  deadlift: ['hinge', 'A full-body lift from the floor that loads the posterior chain.', 'Stand with the bar over mid-foot, feet hip-width | Hinge down, grip the bar, flatten your back and brace | Push through the floor and stand tall with the bar close to your legs | Reverse the movement to lower the bar to the floor'],
  rdl: ['hinge', 'A hip-hinge lift focusing on the hamstrings and glutes.', 'Stand holding the bar at your thighs | Push your hips back with soft knees, sliding the bar down your legs | Lower until you feel a strong hamstring stretch | Drive your hips forward to stand tall'],
  db_rdl: ['hinge', 'Dumbbell version of the Romanian deadlift.', 'Hold dumbbells in front of your thighs | Push your hips back, keeping your back flat | Lower the weights to mid-shin | Squeeze your glutes to stand back up'],
  back_extension: [null, 'Strengthens the lower back and glutes.', 'Set the pad at hip height and cross your arms over your chest | Lower your torso with a flat back | Raise until your body is in a straight line | Do not hyperextend at the top'],
  superman: ['hold', 'A floor hold for the lower back.', 'Lie face-down with arms extended overhead | Lift your arms, chest and legs off the floor | Hold, squeezing your glutes and back | Lower with control'],
  barbell_curl: ['curl', 'A classic biceps builder.', 'Stand holding the bar with an underhand grip, arms straight | Curl the bar up, keeping your elbows pinned to your sides | Squeeze at the top | Lower slowly to straight arms'],
  db_curl: ['curl', 'Dumbbell curls for the biceps.', 'Stand with dumbbells at your sides, palms forward | Curl the weights up without swinging | Squeeze at the top | Lower slowly'],
  hammer_curl: ['curl', 'Neutral-grip curl that hits the biceps and forearms.', 'Hold dumbbells at your sides with palms facing in | Curl up keeping your palms facing each other | Pause at the top | Lower slowly'],
  cable_curl: ['curl', 'Cable curl with constant tension.', 'Stand facing a low cable with a straight or EZ bar | Curl the bar up, elbows pinned | Squeeze the biceps at the top | Lower slowly'],
  band_curl: ['bandCurl', 'Biceps curl using a resistance band.', 'Stand on the band holding the ends with palms forward | Curl your hands to your shoulders | Squeeze at the top | Lower slowly against the band'],
  tricep_pushdown: ['pushdown', 'Cable pushdown that isolates the triceps.', 'Stand at a high cable and grip the bar or rope with elbows at your sides | Push down until your arms are straight | Squeeze the triceps | Let the handle rise slowly until your forearms are just past parallel'],
  skullcrusher: ['skullcrusher', 'Lying triceps extension.', 'Lie on a bench holding a bar or dumbbells over your chest with straight arms | Bend only at the elbows to lower the weight toward your forehead | Keep your upper arms still | Extend back to straight arms'],
  overhead_tri_ext: ['overhead', 'Overhead extension that stretches the long head of the triceps.', 'Hold one dumbbell overhead with both hands | Bend your elbows to lower it behind your head | Keep your elbows pointing forward | Extend back to straight arms'],
  band_tri_ext: ['bandPushdown', 'Band pushdown for the triceps.', 'Anchor a band overhead and hold the ends with elbows at your sides | Push your hands down until your arms are straight | Squeeze the triceps | Return slowly'],
  bench_dip: ['benchDip', 'Triceps dip using a bench or chair.', 'Sit on the edge of a bench, hands beside your hips, then slide your hips forward | Lower your body by bending your elbows to about 90° | Keep your back close to the bench | Press back up to straight arms'],
  diamond_pushup: ['pushup', 'Close-grip push-up that emphasizes the triceps.', 'Start in a high plank with your hands forming a diamond under your chest | Lower your chest to your hands | Keep your elbows tucked | Press back up'],
  wrist_curl: [null, 'Builds forearm strength.', 'Rest your forearms on a bench or thighs, palms up, holding weights | Lower the weights by extending your wrists | Curl your wrists up as high as you can | Lower slowly'],
  farmer_carry: ['carry', 'Walking with heavy weights for grip, traps and core.', 'Pick up a heavy weight in each hand and stand tall | Keep your shoulders back and core braced | Walk with short controlled steps | Stop when time is up and set the weights down carefully'],
  squat: ['squat', 'The king of leg exercises with a barbell on your back.', 'Place the bar on your upper back and unrack, feet shoulder-width | Brace your core and push your hips back and down | Descend until your thighs are at least parallel | Drive up through your whole foot to stand'],
  front_squat: ['squat', 'A squat with the bar on the front of your shoulders for more quad focus.', 'Rest the bar on your front delts with elbows high | Brace and sit straight down between your hips | Keep your chest tall | Drive up to standing'],
  goblet_squat: ['squat', 'A beginner-friendly squat holding a weight at your chest.', 'Hold a dumbbell vertically at your chest | Sit down between your knees, chest tall | Descend until your elbows touch your knees | Stand back up powerfully'],
  kb_goblet_squat: ['squat', 'Goblet squat using a kettlebell.', 'Hold a kettlebell by the horns at your chest | Squat down, keeping your torso upright | Pause at the bottom | Drive back up'],
  leg_press: [null, 'Machine press for the quads and glutes.', 'Sit in the machine with feet shoulder-width on the platform | Release the safeties and lower the sled until your knees are about 90° | Do not let your lower back lift off the pad | Press the sled away without locking your knees'],
  lunge: ['lunge', 'A single-leg movement for quads and glutes.', 'Stand holding dumbbells at your sides | Step forward and lower until both knees are about 90° | Keep your torso upright | Push through your front foot back to the start and alternate legs'],
  bw_lunge: ['lunge', 'Bodyweight lunge.', 'Stand tall with hands on your hips | Step forward and lower until both knees are about 90° | Keep your front knee over your ankle | Push back to standing and alternate legs'],
  bulgarian_split: ['lunge', 'A rear-foot-elevated split squat that really challenges the legs.', 'Hold dumbbells at your sides and place your rear foot on a bench behind you | Lower straight down until your front thigh is parallel | Keep your torso upright | Drive up through your front heel'],
  step_up: ['stepUp', 'Step onto a box or bench to work quads and glutes.', 'Stand facing a sturdy bench holding weights | Place one foot fully on the bench | Drive through that heel to stand on the bench | Step down slowly and switch legs'],
  bw_squat: ['squat', 'Basic bodyweight squat.', 'Stand with feet shoulder-width apart | Push your hips back and bend your knees to lower | Go as deep as you can with a flat back | Stand back up and squeeze your glutes'],
  jump_squat: ['jumpSquat', 'Explosive squat for power and conditioning.', 'Squat down to about parallel | Explode upward, leaving the ground | Land softly with bent knees | Go straight into the next rep'],
  wall_sit: ['wallSit', 'A static quad hold against a wall.', 'Lean your back against a wall and slide down until your thighs are parallel | Keep knees over ankles, back flat on the wall | Hold for the full time | Slide up slowly to finish'],
  hip_thrust: ['hipThrust', 'The best glute builder with a barbell across your hips.', 'Sit with your upper back on a bench and the bar across your hips | Plant your feet and drive your hips up until your torso is flat | Squeeze your glutes at the top | Lower under control'],
  glute_bridge: ['bridge', 'Floor-based glute builder.', 'Lie on your back with knees bent and feet flat | Drive through your heels to lift your hips | Squeeze your glutes at the top | Lower slowly'],
  db_glute_bridge: ['bridge', 'Glute bridge with a dumbbell across your hips.', 'Lie on your back with a dumbbell on your hips, knees bent | Drive your hips up | Squeeze at the top | Lower slowly'],
  leg_curl_band: ['legCurl', 'Hamstring curl using a resistance band.', 'Anchor a band and loop it around your ankle | Curl your heel toward your glutes | Squeeze the hamstring | Return slowly'],
  kb_swing: ['swing', 'An explosive hip hinge for glutes, hamstrings and conditioning.', 'Stand with feet wider than shoulders, kettlebell in front of you | Hike the bell back between your legs | Snap your hips forward to swing the bell to chest height | Let it fall back as you hinge again'],
  good_morning: ['hinge', 'A barbell hip hinge for hamstrings and lower back.', 'Place the bar on your upper back and brace | Push your hips back with a flat back until your torso is nearly parallel to the floor | Feel the hamstring stretch | Squeeze your glutes to stand up'],
  calf_raise: ['calf', 'Builds the calves.', 'Stand tall with the balls of your feet on a step or the floor | Rise up onto your toes as high as possible | Pause at the top | Lower slowly through a full stretch'],
  db_calf_raise: ['calf', 'Loaded calf raise with dumbbells.', 'Stand holding dumbbells at your sides | Rise onto your toes as high as possible | Pause at the top | Lower slowly'],
  side_lunge: ['sideLunge', 'A lateral lunge for the inner thighs and glutes.', 'Stand with feet together | Step wide to one side and sit back into that hip | Keep the other leg straight | Push off to return and alternate sides'],
  sumo_squat: ['sumoSquat', 'A wide-stance squat that targets inner thighs and glutes.', 'Stand with feet wider than your shoulders, toes turned out | Hold a weight at your chest | Lower straight down with knees tracking over toes | Stand up and squeeze your glutes'],
  plank: ['plank', 'A core hold that trains the whole trunk.', 'Rest on your forearms and toes with elbows under your shoulders | Squeeze your glutes and brace your abs so your body is in a straight line | Breathe steadily | Hold for the full time'],
  side_plank: ['sidePlank', 'A side-lying hold for the obliques.', 'Lie on your side with your elbow under your shoulder | Lift your hips so your body is in a straight line | Hold without letting your hips drop | Switch sides'],
  crunch: ['crunch', 'Basic ab exercise.', 'Lie on your back with knees bent and hands by your temples | Curl your shoulders off the floor by contracting your abs | Pause at the top | Lower slowly'],
  bicycle_crunch: ['bicycleCrunch', 'A rotating crunch for abs and obliques.', 'Lie on your back with hands by your head | Bring one knee toward your chest while rotating the opposite elbow to it | Switch sides in a pedalling motion | Keep your lower back pressed down'],
  leg_raise: ['legRaise', 'Lower abs exercise.', 'Lie on your back with legs straight and hands under your hips | Raise your legs until they are vertical | Lower them slowly without arching your back | Stop just above the floor and repeat'],
  hanging_leg_raise: ['hangingLegRaise', 'Advanced ab exercise from a bar.', 'Hang from a bar with straight arms | Raise your legs together until they are parallel to the floor or higher | Control the descent without swinging | Repeat'],
  russian_twist: [null, 'Rotational core exercise.', 'Sit with knees bent and lean back slightly | Hold your hands or a weight at your chest | Rotate your torso to one side, then the other | Keep your chest tall'],
  mountain_climber: ['mountainClimber', 'A dynamic plank that builds core and conditioning.', 'Start in a high plank | Drive one knee toward your chest | Quickly switch legs | Keep your hips low and core tight'],
  dead_bug: ['deadBug', 'A controlled core exercise.', 'Lie on your back with arms up and knees bent at 90° | Lower the opposite arm and leg toward the floor | Keep your lower back pressed down | Return and switch sides'],
  ab_wheel: [null, 'A demanding core rollout.', 'Kneel holding an ab wheel under your shoulders | Roll forward while keeping your back flat | Stop before your hips sag | Pull back to the start using your abs'],
  cable_crunch: ['crunch', 'Weighted ab crunch using a cable.', 'Kneel facing a high cable with a rope behind your head | Curl your torso down by contracting your abs | Hold at the bottom | Return slowly'],
  woodchop: ['chop', 'A rotational core movement.', 'Set a cable high and stand sideways to it | Pull the handle diagonally across your body to your opposite hip | Rotate through your torso and pivot your feet | Return slowly and switch sides'],
  hollow_hold: ['hollowHold', 'A gymnastics core hold.', 'Lie on your back with arms overhead | Lift your shoulders and legs off the floor | Press your lower back into the floor | Hold for the full time'],
  bird_dog: ['birdDog', 'A stability exercise for the core and lower back.', 'Start on hands and knees | Extend one arm and the opposite leg until they are in line with your body | Hold for a second without rotating your hips | Switch sides'],
  burpee: ['burpee', 'A full-body conditioning move.', 'Stand tall, then squat and place your hands on the floor | Jump or step your feet back to a plank | Do a push-up, then return your feet to your hands | Jump up with your arms overhead'],
  thruster: ['thruster', 'A squat into an overhead press.', 'Hold dumbbells at your shoulders | Squat down to parallel | Drive up and use the momentum to press the weights overhead | Lower them back to your shoulders and repeat'],
  kb_clean_press: ['cleanPress', 'A kettlebell clean followed by an overhead press.', 'Swing the kettlebell back between your legs | Drive your hips and pull it to the rack position at your shoulder | Press it overhead until your arm is straight | Lower to the rack, then down, and repeat'],
  box_jump: ['boxJump', 'Explosive jump onto a box.', 'Stand facing a sturdy box | Dip into a quarter squat and swing your arms | Jump up and land softly on the box with bent knees | Step down and reset'],
  band_pull_apart: ['pullApart', 'Band exercise for the rear delts and upper back.', 'Hold a band in front of you at chest height with straight arms | Pull your hands apart until the band touches your chest | Squeeze your shoulder blades | Return slowly'],
  jumping_jacks: ['jack', 'Classic full-body cardio.', 'Stand with feet together and arms at your sides | Jump your feet wide while raising your arms overhead | Jump back to the start | Keep a steady rhythm'],
  high_knees: ['highKnees', 'Cardio that raises your heart rate quickly.', 'Stand tall | Run in place, driving your knees up to hip height | Pump your arms | Stay light on your feet'],
  jump_rope: ['jumpRope', 'Rope skipping for cardio and coordination.', 'Hold the rope handles at hip height | Turn the rope with your wrists | Jump just high enough to clear it | Land softly on the balls of your feet'],
  treadmill_run: ['run', 'Steady jogging indoors.', 'Start at a walking pace and warm up | Build to a comfortable jog | Keep an upright posture and relaxed shoulders | Cool down at a walk'],
  bike_ride: ['bike', 'Low-impact cardio on a stationary bike.', 'Adjust the seat so your knee is slightly bent at the bottom of the pedal stroke | Pedal at a steady cadence | Adjust the resistance for your target effort | Stay relaxed through your upper body'],
  row_machine: ['rower', 'Full-body cardio on a rowing machine.', 'Strap in with knees bent and arms straight | Push with your legs first, then lean back and pull the handle to your ribs | Reverse the sequence: arms, torso, then bend the knees | Keep a smooth steady rhythm'],
  shadow_boxing: ['shadowBox', 'Cardio punching drill.', 'Stand in a staggered stance with fists up | Throw jabs, crosses and hooks in the air | Stay light on your feet and rotate your hips | Keep moving for the full time'],
  skater_hops: ['skaterHop', 'Side-to-side hops for conditioning.', 'Stand on one leg | Hop sideways to land on the other leg with your knee bent | Swing your arms to balance | Keep alternating'],
};

const KIND_STEPS: Record<string, string[]> = {
  weighted: ['Set up with a stable stance and a load you can control', 'Perform the movement through a full range of motion', 'Pause briefly at the hardest point', 'Return slowly and keep good form on every rep'],
  bodyweight: ['Get into the starting position with a braced core', 'Perform the movement under control through a full range of motion', 'Pause briefly at the hardest point', 'Return slowly and repeat'],
  timed: ['Get into position and brace your core', 'Hold the position with steady breathing', 'Keep good form until the timer ends', 'Rest and repeat'],
  cardio: ['Warm up at an easy pace', 'Move at a steady, challenging pace', 'Keep good posture and breathe steadily', 'Cool down gradually'],
};

export function guidanceFor(ex: { id: string; name: string; kind: string }, muscleNames: string[] = []): Guidance {
  const raw = RAW[ex.id];
  if (raw) return { pose: raw[0], description: raw[1], steps: raw[2].split(' | ') };
  return {
    pose: null,
    description: `${ex.name} works ${muscleNames.length ? muscleNames.join(', ').toLowerCase() : 'your body'}. Add your own notes by choosing a similar exercise as a reference.`,
    steps: KIND_STEPS[ex.kind] ?? KIND_STEPS.bodyweight,
  };
}

export const GUIDED_EXERCISE_IDS = Object.keys(RAW);
