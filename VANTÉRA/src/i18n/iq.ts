// النص العراقي. المفتاح هو الجملة الإنكليزية مثل ما هي مكتوبة بالمكوّن أو بملف البيانات، والقيمة هي اللي تظهر بالنسخة العراقية.
export const iq: Record<string, string> = {
  // أسماء المشاريع تبقى مثل ما هي
  ...Object.fromEntries(['The Grand Residence', 'Azure Living', 'The Horizon', 'Verde Estates', 'The Signature', 'Noir Tower'].map((n) => [n, n])),

  // التنقل والتذييل
  'Skip to content': 'انتقل للمحتوى', 'Main': 'الرئيسي', 'Menu': 'القائمة', 'Close': 'إغلاق', 'VANTÉRA, home': 'VANTÉRA، الصفحة الرئيسية',
  'Projects': 'المشاريع', 'Explore in 3D': 'استكشف البرج', 'For developers': 'للمطورين', 'Technology': 'التقنية', 'Contact': 'تواصل ويانا',
  'Company': 'الشركة', 'The experience': 'التجربة', 'Light and weather': 'الضوء والجو', 'Experiences': 'التجارب', 'Interactive tower': 'البرج التفاعلي', 'Residence walk-through': 'جولة داخل الشقة', 'How it works': 'شلون تشتغل', 'Start a project': 'ابدي مشروعك',
  'All rights reserved.': 'جميع الحقوق محفوظة.',
  'All projects shown are concept studies, not built or commissioned work.': 'كل المشاريع المعروضة دراسات تصورية، مو أعمال منفذة ولا مكلفين بيها.',
  'Potted plant in the interiors:': 'نموذج النبتة الداخلية:',

  // الافتتاح
  'Introduction': 'المقدمة', 'The Grand Residence at dusk, a tall stepped tower above a city, its windows still dark': 'برج The Grand Residence وقت المغرب فوق المدينة، وشبابيكه بعدها مطفية',
  'Architecture, Beyond Imagination.': 'العمارة،\nأبعد\u00a0من\u00a0الخيال.',
  'We transform architectural vision into immersive digital experiences, allowing every space to be explored, understood, and experienced before it becomes reality.': 'نحوّل الرؤية المعمارية إلى تجربة رقمية تعيشها من جوّه، تستكشف بيها كل مساحة وتفهمها وتحس بيها قبل ما تصير حقيقة.',
  'EXPLORE OUR WORLD': 'استكشف عالمنا', 'DISCOVER OUR TECHNOLOGY': 'اكتشف تقنيتنا', 'Scroll': 'انزل', 'The Grand Residence, concept study': 'The Grand Residence، دراسة تصورية',

  // التجربة
  'Not Just a Visualization. A New Dimension of Experience.': 'مو\u00a0مجرد\u00a0صورة. بُعد\u00a0جديد\u00a0للتجربة.',
  'Traditional presentations stop at the picture. We keep the building open: a developer can turn it, enter it and change the weather outside its windows, and a buyer can find the one apartment that is theirs, before the ground is broken.': 'العروض التقليدية توقف عند الصورة. إحنا نخلي المبنى مفتوح: المطوّر يلفّه ويدخله ويغيّر الجو ورا شبابيكه، والمشتري يلقى شقته بالضبط، قبل أول ضربة أساس.',
  'From drawing to place': 'من الرسم إلى المكان',
  'A drawing': 'رسم', 'A buyer is handed lines and asked to imagine the rest. Most people cannot read a plan, and few will say so.': 'ننطي المشتري خطوط ونطلب منه يتخيل الباقي. أغلب الناس ما تقرا المخطط، والقليل يعترف بهالشي.',
  'A rendering': 'صورة', 'One flattering angle, one perfect afternoon. It is beautiful, and it answers only the question it was made for.': 'زاوية وحدة حلوة، وعصرية وحدة مثالية. صورة جميلة، بس تجاوب على السؤال اللي انعملت إله وبس.',
  'A place': 'مكان', 'The same model, now running. The sun moves, the street wakes up, and the viewer decides where to stand.': 'نفس النموذج، بس صار حي. الشمس تتحرك، والشارع يصحى، والمشاهد هو اللي يختار وين يوقف.',
  'Line drawing of the tower and city': 'رسم خطي للبرج والمدينة', 'Rendering of the same view in the morning': 'نفس المنظر الصبح', 'The same view in golden-hour light': 'نفس المنظر بضوء الساعة الذهبية', 'The same view at sunset with lights coming on': 'نفس المنظر وقت الغروب والأضوية تشتغل',
  'Azure Living, standing at the shared pool': 'Azure Living، وأنت واقف يم المسبح المشترك',
  'Whole developments, not single views': 'مشروع كامل، مو لقطة وحدة',
  'Walk from the lane to the lake, from the lobby to the forty-first floor, from the hallway to the bath. Every view belongs to the same model, so nothing contradicts anything else.': 'امشي من الشارع للبحيرة، ومن اللوبي للطابق الواحد والأربعين، ومن الممر للحمّام. كل المشاهد من نفس النموذج، فماكو شي يناقض شي.',
  'Verde Estates, a few steps later at the lake': 'Verde Estates، بعد كم خطوة عند البحيرة',
  'Infinity pool at Azure Living running into the sea horizon': 'مسبح Azure Living يمتد لأفق البحر', 'Lake and pavilion at Verde Estates in golden light': 'البحيرة والجناح بمشروع Verde Estates بضوء ذهبي',

  // المشاريع
  'We don’t just present buildings. We create digital experiences that bring architecture to life.': 'إحنا ما نعرض مباني وبس. نصنع تجارب رقمية تنطي العمارة حياة.',
  'Six concept studies, designed and produced by VANTÉRA to show what we can make for a developer. None of them is a commissioned or constructed project.': 'ست دراسات تصورية، صممتها وأنتجتها VANTÉRA حتى تبيّن شنو نكدر نسوي للمطوّر. ولا واحد منها مشروع منفذ أو مكلفين بيه.',
  'Open project': 'افتح المشروع',

  // استكشاف البرج
  'Explore the impossible': 'استكشف المستحيل',
  'This is not a film. The Grand Residence is running in your browser as a real-time 3D model. Turn it, pick any of its floors, walk into a furnished apartment, then change the hour and the weather while you stand there.': 'هذا مو فيلم. The Grand Residence شغّال هسه بمتصفحك كنموذج ثلاثي الأبعاد حي. لفّه، اختار أي طابق، ادخل شقة مفروشة، وغيّر الوقت والجو وأنت واقف بيها.',
  'Aerial view of The Grand Residence, shown while the 3D model loads': 'منظر جوي للبرج يظهر لحد ما يتحمّل النموذج',
  'Interactive 3D model. Drag or use the arrow keys to turn, plus and minus to zoom.': 'نموذج ثلاثي الأبعاد تفاعلي. اسحب أو استخدم الأسهم حتى تلفّه، وزائد وناقص للتقريب.',
  'START THE 3D MODEL': 'شغّل النموذج', 'of the model loaded': 'من النموذج تحمّل',
  'The 3D model could not start here. Your browser may have graphics acceleration turned off.': 'النموذج ما اشتغل بهالمتصفح. يمكن تسريع الرسوميات مطفي عندك.', 'Try again': 'حاول مرة ثانية',
  'Drag to turn': 'اسحب حتى تلفّه', 'Drag to look around': 'اسحب حتى تباوع حواليك', 'Zoom in': 'تقريب', 'Zoom out': 'تبعيد', 'Floor plan': 'المخطط', 'Viewpoint': 'زاوية النظر', 'Room': 'الغرفة',
  'Enter the residence': 'ادخل الشقة', 'Step inside': 'ادخل جوّه', 'Back outside': 'اطلع برّه', 'Floor': 'الطابق', 'All': 'الكل', 'Residence': 'الشقة', 'Residence on this floor': 'الشقة بهالطابق', 'Time': 'الوقت', 'Time of day': 'وقت اليوم', 'Weather': 'الجو',
  'Preparing the residence…': 'نجهّز الشقة…', 'The residence could not load. Try again': 'الشقة ما تحمّلت. حاول مرة ثانية',
  'Tower': 'البرج', 'Skyline': 'الأفق', 'Grounds': 'الحديقة', 'Crown': 'القمة', 'From the sea': 'من البحر', 'Aerial': 'من الجو', 'Pool terrace': 'تراس المسبح', 'Ribbons': 'الأشرطة', 'Street': 'الشارع', 'Estate': 'المجمّع', 'Plan': 'من فوق', 'Villa garden': 'حديقة الفيلا', 'Lake': 'البحيرة', 'Entrance': 'المدخل', 'Living side': 'جهة الصالة',
  'Living': 'الصالة', 'Dining': 'الطعام', 'Kitchen': 'المطبخ', 'Bedroom': 'غرفة النوم', 'Bath': 'الحمّام', 'Study': 'المكتب', 'Loggia': 'اللوجيا',

  // الضوء والجو
  'Every Moment. Every Perspective.': 'كل\u00a0لحظة. كل\u00a0زاوية.',
  'Experience how light, atmosphere, and environment transform the way architecture is perceived.': 'شوف شلون الضوء والجو والمحيط يغيّرون إحساسك بالعمارة.',
  'The Grand Residence from one fixed viewpoint': 'The Grand Residence من نفس النقطة',
  'Morning': 'الصبح', 'Golden hour': 'الساعة الذهبية', 'Sunset': 'الغروب', 'Night': 'الليل', 'Rain': 'مطر', 'Cloud': 'غيم', 'Clear': 'صافي', 'Day': 'النهار', 'Dusk': 'المغرب', 'Afternoon': 'العصر', 'Dawn mist': 'ضباب الفجر', 'Overcast': 'مغيّم', 'Sun': 'شمس', 'Clear night': 'ليل صافي',

  // داخل الشقة
  'Step Inside Before It Exists.': 'ادخلها قبل ما تنبني.',
  'No one has poured this concrete. The apartment can still be walked, measured and judged by the light in the kitchen at eight in the morning. Choose a room on the plan.': 'محد صبّ هالكونكريت لحد هسه. ومع هذا تكدر تمشي بالشقة وتقيسها وتحكم عليها من ضوء المطبخ الساعة ثمانية الصبح. اختار غرفة من المخطط.',
  'Oak floor, wool rug, two marble tables. The ceiling raft hides the lamps that light the perimeter.': 'أرضية بلوط، سجادة صوف، وطاولتين مرمر. السقف المعلّق يخفي الأضوية اللي تنوّر أطراف الصالة.',
  'Eight seats under a single brass line. From here the view runs the full 14 metres to the travertine wall.': 'ثمن مقاعد تحت خط نحاس واحد. من هنا النظر يمتد 14 متر كاملة لحد جدار الترافرتين.',
  'One slab of marble folded into an island, walnut to the ceiling, brass where the hand goes.': 'لوح مرمر واحد انطوى وصار جزيرة، وخشب جوز لحد السقف، ونحاس بكل مكان توصله الإيد.',
  'The bed faces the skyline. Six wardrobe doors close the wall behind you.': 'السرير مواجه لأفق المدينة، وست أبواب خزانة تسد الجدار اللي وراك.',
  'Marble on every surface that meets water, and a tub placed for the view.': 'مرمر على كل سطح يوصله الماي، وحوض مكانه محسوب على المنظر.',
  'Living area with a long curved sofa facing the windows': 'صالة بيها قنفة طويلة منحنية مقابل الشبابيك', 'View from the dining end towards the travertine wall': 'منظر من جهة الطعام باتجاه جدار الترافرتين', 'Kitchen with a marble island and walnut wall': 'مطبخ بجزيرة مرمر وجدار خشب جوز', 'Main bedroom with a channelled headboard and corner view': 'غرفة النوم الرئيسية بإطلالة زاوية', 'Bathroom with a freestanding tub by the window': 'حمّام بحوض مستقل يم الشباك',
  'Boucle, marble and travertine at arm’s length': 'قماش بوكليه ومرمر وترافرتين، على بُعد إيدك', 'The same room after dark, with the panorama it was planned around': 'نفس الصالة بالليل، ويا البانوراما اللي انرسمت على أساسها', 'The plan above and this picture come from one model, so they can never disagree': 'المخطط اللي فوق وهاي الصورة من نموذج واحد، فمستحيل يختلفون',
  'Seating group: marble table, curved armchair, travertine wall': 'جلسة: طاولة مرمر وكرسي منحني وجدار ترافرتين', 'The living room at night with the city lit beyond the glass': 'الصالة بالليل والمدينة منوّرة ورا الزجاج', 'The furnished residence from directly above': 'الشقة المفروشة من فوق مباشرة', 'Residence plan': 'مخطط الشقة',

  // من الأفق إلى البيت
  'From Skyline to Living Space': 'من أفق المدينة لقلب البيت', 'From skyline to living space': 'من أفق المدينة لقلب البيت',
  'City': 'المدينة', 'Four hundred metres up. The site is one dark square among thousands of lights.': 'أربعمية متر فوق. الموقع مربع مظلم واحد بين آلاف الأضوية.',
  'Compound': 'المجمّع', 'Lawns, water and a canopy: how people arrive.': 'ثيّل وماي ومظلة: هيج يوصلون الناس.',
  'Sixty-two storeys, 199 front doors.': 'اثنين وستين طابق، و199 باب بيت.', 'Level 41. Four residences, four corners.': 'الطابق 41. أربع شقق، وأربع زوايا.',
  'Apartment': 'الشقة', 'Residence A with its ceiling lifted off.': 'الشقة A والسقف مرفوع عنها.', 'Interior': 'من الداخل', 'You are standing beside the sofa, looking back at the city you came from.': 'أنت هسه واقف يم القنفة، وتباوع على المدينة اللي جيت منها.',

  // للمطورين
  'Give Your Next Development a New Way to Be Experienced.': 'انطي مشروعك الجاي طريقة جديدة ينعاش بيها.',
  'Present before construction': 'اعرضه قبل ما ينبني', 'Open the sales conversation while the site is still a field. The model is built from your drawings and changes when they change.': 'ابدي حديث البيع والموقع بعده أرض فاضية. النموذج ينبني من مخططاتك، ويتغيّر وياها.',
  'Make the layout understood': 'خلي المخطط مفهوم', 'Buyers walk the plan instead of decoding it. They find out for themselves whether the kitchen sees the sea.': 'المشتري يمشي بالمخطط بدل ما يفك رموزه، ويشوف بنفسه إذا المطبخ يطل على البحر.',
  'Hold attention in the room': 'اكسب انتباه الحضور', 'A presentation that answers questions is harder to leave than one that plays. Ask for level 30 at sunset, and there it is.': 'العرض اللي يجاوب على الأسئلة أصعب ينترك من فيديو يشتغل ويخلص. اطلب الطابق 30 وقت الغروب، وتشوفه كدامك.',
  'Show the view and the neighbours': 'بيّن الإطلالة والجيران', 'Surroundings, sun path and outlook are part of the model, so each apartment can be judged by what it faces.': 'المحيط وحركة الشمس والإطلالة كلها جزء من النموذج، فتكدر تحكم على كل شقة من إطلالتها.',
  'Raise the standard of the material': 'ارفع مستوى موادك التسويقية', 'Films, stills, plans and cutaways come from one source. Every brochure page matches every screen.': 'الأفلام والصور والمخططات والمقاطع كلها من مصدر واحد. كل صفحة بالبروشور تطابق كل شاشة.',
  'Give sales a tool of their own': 'انطي فريق المبيعات أداته', 'A digital sales experience for the showroom, the meeting abroad and the buyer’s own phone, opened in a browser.': 'تجربة بيع رقمية لصالة العرض، ولاجتماع برّه البلد، ولموبايل المشتري نفسه، وتنفتح بالمتصفح.',
  'Verde Estates from the air': 'Verde Estates من الجو', 'Furnished residence from above': 'الشقة المفروشة من فوق', 'The Grand Residence at sunset': 'The Grand Residence وقت الغروب', 'City view from a living room': 'المدينة من شباك الصالة', 'Azure Living terraces': 'تراسات Azure Living', 'Noir Tower in the rain': 'Noir Tower بالمطر',

  // التقنية
  'One model, cut open.': 'نموذج واحد، نفتحه كدامك.',
  'Everything on this site was produced from six digital buildings. This drawing is one of them, sliced through its core. The notes say what the model carries.': 'كل شي بهالموقع طلع من ست مباني رقمية. هذا الرسم واحد منها، مقصوص من قلبه، والملاحظات تكول شنو شايل النموذج.',
  'Real-time 3D environments': 'بيئات ثلاثية الأبعاد حية', 'Sky, streets and rooms are drawn as you look at them, at the speed your screen allows.': 'السما والشوارع والغرف تنرسم وأنت تباوع عليها، بالسرعة اللي تتحملها شاشتك.',
  'Interactive building models': 'نماذج مباني تفاعلية', 'Each floor and residence is an object with an address, not a patch of pixels.': 'كل طابق وكل شقة عنصر إله عنوان، مو بقعة بصورة.',
  'Environmental simulation': 'محاكاة البيئة', 'One sun, one sky and one rain cloud drive every surface, inside and out.': 'شمس وحدة وسما وحدة وغيمة مطر وحدة تتحكم بكل سطح، جوّه وبرّه.',
  'Spatial exploration': 'استكشاف المكان', 'Move from four hundred metres above the city to a chair by the window without a cut.': 'انتقل من ارتفاع أربعمية متر فوق المدينة لكرسي يم الشباك، بلا قطع.',
  'Architectural visualization': 'إظهار معماري', 'Stills are path-traced from the same model, so print and screen agree.': 'الصور الثابتة محسوب ضوؤها من نفس النموذج، فالمطبوع والشاشة متطابقين.',
  'Browser-based exploration': 'استكشاف من المتصفح', 'No installation. Models are compressed to under three megabytes and adjust to the device.': 'بلا تنصيب. النماذج مضغوطة لأقل من ثلاث ميغابايت، وتتكيّف ويا الجهاز.',
  'Digital architectural experiences': 'تجارب معمارية رقمية', 'Plans, cutaways and tours stay linked. Change the design once and all of them follow.': 'المخططات والمقاطع والجولات تبقى مترابطة. غيّر التصميم مرة، وكلها تتبعه.',
  'Cutaway section through the full height of The Grand Residence': 'مقطع بكامل ارتفاع The Grand Residence', 'Levels': 'المناسيب',

  // الختام
  'THE FUTURE OF ARCHITECTURE IS EXPERIENCED.': 'مستقبل العمارة تجربة تنعاش.', 'Let’s transform your next development into an experience worth exploring.': 'خلّينا نحوّل مشروعك الجاي لتجربة تستاهل الاستكشاف.', 'CREATE YOUR EXPERIENCE': 'اصنع تجربتك', 'Looking up Noir Tower in the rain, a line of light running to the crown': 'Noir Tower من تحت بالمطر، وخط ضوء صاعد للقمة',
  'Compare': 'قارن بين',

  // عناوين الصفحات
  'VANTÉRA: immersive architectural experiences for property developers': 'VANTÉRA: تجارب معمارية غامرة للمطورين العقاريين',
  'VANTÉRA turns residential towers and developments into interactive 3D experiences that developers, investors and buyers can explore before construction.': 'VANTÉRA تحوّل الأبراج والمشاريع السكنية لتجارب ثلاثية الأبعاد تفاعلية، يستكشفها المطورون والمستثمرون والمشترون قبل البناء.',

  // التواصل
  'Create your experience | VANTÉRA': 'اصنع تجربتك | VANTÉRA', 'Tell VANTÉRA about your development and prepare a project brief for an interactive architectural experience.': 'خبّر VANTÉRA عن مشروعك، وجهّز ملخص لتجربة معمارية تفاعلية.', 'Entrance of The Grand Residence at dusk across the reflecting pool': 'مدخل The Grand Residence وقت المغرب من ورا حوض الماي',
  'Create your experience': 'اصنع تجربتك', 'Tell us about the development. A site plan and an idea are enough to begin.': 'خبّرنا عن مشروعك. مخطط موقع وفكرة يكفون حتى نبدي.',
  'Your name': 'اسمك', 'Enter your name so we know who to reply to.': 'اكتب اسمك حتى نعرف على منو نرد.', 'Email': 'الإيميل', 'Enter a complete email address, for example name@company.com.': 'اكتب إيميل كامل، مثلاً name@company.com', 'Location of the development': 'موقع المشروع', 'Type of development': 'نوع المشروع', 'Stage': 'المرحلة',
  'Residential tower': 'برج سكني', 'Waterfront': 'واجهة مائية', 'Compound or villas': 'مجمّع أو فلل', 'Interiors': 'تصميم داخلي', 'Mixed use': 'متعدد الاستخدام', 'Early concept': 'فكرة أولية', 'Design in progress': 'التصميم شغّال', 'Drawings complete': 'المخططات جاهزة', 'Under construction': 'قيد التنفيذ',
  'What should people be able to experience?': 'شنو تريد الناس تعيش بالتجربة؟', 'PREPARE THE BRIEF': 'جهّز الملخص', 'Your brief is ready': 'ملخصك جاهز',
  'Send it from your email app, or copy it.': 'دزّه من تطبيق الإيميل، أو انسخه.', 'Nothing has been sent yet. Open it in your email app and add your VANTÉRA contact, or copy the text.': 'لحد هسه ما اندز شي. افتحه بتطبيق الإيميل وضيف جهة تواصلك بـ VANTÉRA، أو انسخ النص.',
  'OPEN IN EMAIL': 'افتحه بالإيميل', 'COPY THE TEXT': 'انسخ النص', 'COPIED': 'انتسخ', 'SELECTED, PRESS CTRL+C': 'النص محدد، اضغط CTRL+C', 'Change something': 'عدّل شي',
  'Name': 'الاسم', 'Location': 'الموقع', 'Development': 'نوع المشروع', 'Experience': 'التجربة المطلوبة', 'Project brief for VANTÉRA': 'ملخص مشروع لـ VANTÉRA',

  // صفحة المشروع
  'Architectural concept': 'الفكرة المعمارية', 'Explore the model': 'استكشف النموذج', 'This is a real-time 3D model, not a video.': 'هذا نموذج حي، مو فيديو.', 'Two path-traced pictures from the same viewpoint. Drag the line to compare them.': 'صورتين من نفس النقطة. اسحب الخط وقارن بينهم.', 'Cutaway': 'المقطع', 'Next project': 'المشروع الجاي',
  'Concept study': 'دراسة تصورية', 'Status': 'الحالة', 'Storeys': 'الطوابق', 'Height': 'الارتفاع', 'Footprint': 'المساحة الأرضية', 'Living and dining': 'الصالة والطعام', 'Main bedroom': 'غرفة النوم الرئيسية', 'Clear height': 'ارتفاع السقف', 'Living room': 'الصالة', 'Main bathroom': 'الحمّام الرئيسي',
  'Typical floor: four residences in a pinwheel around the core': 'طابق نموذجي: أربع شقق تلتف حول المركز', 'Level 33 with three residences around the core and the outlines of other floors': 'الطابق 33 بثلاث شقق حول المركز ويا حدود طوابق ثانية', 'Terrace level with three residences behind one terrace': 'طابق التراس بثلاث شقق ورا تراس واحد', 'Level 22 with ground and roof outlines': 'الطابق 22 ويا حدود الأرض والسطح', 'Masterplan with lake, villas, apartment houses, club and paths': 'المخطط العام: بحيرة وفلل وعمارات ونادي وممرات', 'Apartments': 'العمارات', 'Villas': 'الفلل', 'Villa': 'فيلا', 'Club': 'النادي',

  // The Grand Residence
  'Residential skyscraper': 'ناطحة سحاب سكنية',
  'Four residences turn around one core. Each arm of the tower stops at its own height, so the building climbs to its crown in steps.': 'أربع شقق تلتف حول مركز واحد. كل جناح من البرج يوقف عند ارتفاعه، فالمبنى يصعد لقمته درجة درجة.',
  'The plan is a pinwheel. Every residence takes a full side of the tower and a corner, which gives each one light from two directions and a loggia cut out of its outer edge.': 'المخطط على شكل مروحة. كل شقة تاخذ ضلع كامل من البرج وزاوية، فيوصلها الضوء من جهتين، ومن طرفها الخارجي مقتطعة لوجيا خاصة بيها.',
  'Limestone piers run unbroken from the lobby to the crown. Three open garden floors interrupt them, and after dark the light starts from those gardens and washes up the stone.': 'أعمدة الحجر تصعد متواصلة من اللوبي للقمة، وتقطعها بس ثلاث طوابق حدائق مفتوحة. وبالليل يبدي الضوء من هاي الحدائق ويصعد ويا الحجر.',
  'The Grand Residence at sunset, a stepped limestone tower above a hazy city': 'The Grand Residence وقت الغروب فوق مدينة ضبابية', 'The Grand Residence at dusk with its windows lit, rising over the city skyline': 'The Grand Residence وقت المغرب وشبابيكه منوّرة فوق أفق المدينة',
  'Roof level': 'منسوب السطح', 'Residences per floor': 'الشقق بكل طابق', '4, one on each arm': '4، وحدة بكل جناح', 'Arms end at': 'الأجنحة توقف عند', '62, 56, 50 and 42 storeys': '62 و56 و50 و42 طابق', 'Garden floors': 'طوابق الحدائق',
  'Aerial view at dusk: the tower in its park, streets and river beyond': 'منظر جوي وقت المغرب: البرج بحديقته، والشوارع والنهر وراه', 'The tower stands alone in a city park, so all four façades keep their view.': 'البرج واقف وحده بحديقة المدينة، فالواجهات الأربعة تحتفظ بإطلالتها.',
  'The tower base at dusk seen across the reflecting pool': 'قاعدة البرج وقت المغرب من ورا حوض الماي', 'Arrival across the reflecting pool': 'الوصول من يم حوض الماي', 'Corner loggias and limestone piers in close-up, lit from inside': 'لوجيات الزوايا وأعمدة الحجر من قريب، منوّرة من جوّه', 'Corner loggias, one per residence': 'لوجيا بكل زاوية، وحدة لكل شقة', 'The raked limestone crown in golden-hour light above the city': 'قمة البرج الحجرية بضوء الساعة الذهبية', 'The crown at golden hour': 'القمة بالساعة الذهبية', 'The lit podium, canopy and lawns from above': 'القاعدة المنوّرة والمظلة والثيّل من فوق', 'Podium, canopy and lawns': 'القاعدة والمظلة والحديقة',
  'The Grand Residence from the same viewpoint': 'The Grand Residence من نفس النقطة', 'One camera, one model. Only the sky, the wetness of the ground and the lamps change.': 'كاميرا وحدة ونموذج واحد. بس السما ورطوبة الأرض والأضوية هي اللي تتغير.',
  'Turn the tower, choose a floor and a residence, then walk in through the window.': 'لفّ البرج، اختار الطابق والشقة، وادخل من الشباك.',
  'Typical floor': 'الطابق النموذجي', 'Four residences of 24 by 12 metres around a 12 metre core.': 'أربع شقق، كل وحدة 24 بـ 12 متر، حول مركز عرضه 12 متر.', 'Cutaway drawing through the full height of the tower': 'مقطع بكامل ارتفاع البرج', 'Cut through the core and two arms. The dark bands are the garden floors.': 'مقطع من المركز وجناحين. الأحزمة الغامقة هي طوابق الحدائق.',
  'Living room at dusk with the city through full-height glass': 'الصالة وقت المغرب والمدينة ورا زجاج بكامل الارتفاع', 'Living room, level 41': 'الصالة، الطابق 41', 'Study with a lit walnut bookcase': 'مكتب بمكتبة جوز منوّرة', 'Dark oak, walnut and travertine, tuned for evening light.': 'بلوط غامق وجوز وترافرتين، مضبوطة على ضوء المسا.',
  'Residence A': 'الشقة A', 'South-west arm, any floor up to level 62.': 'الجناح الجنوبي الغربي، بأي طابق لحد الطابق 62.',

  // Azure Living
  'Waterfront residences': 'مساكن على البحر',
  'Three stepped houses on a coastal shelf. Each floor slides back from the one below, and the roof it leaves behind becomes a garden with its own pool.': 'ثلاث مباني متدرجة على حافة الساحل. كل طابق يرجع عن اللي تحته، والسطح اللي يخليه وراه يصير حديقة بمسبحها الخاص.',
  'The section came first. Setting every level back by about three metres gives each home open sky above its terrace and nothing but water in front of it.': 'بدينا من المقطع. من كل طابق يرجع حوالي ثلاثة متر، كل بيت تصير فوق تراسه سما مفتوحة، وكدامه بس البحر.',
  'The slab edges are drawn as long waves that shift from floor to floor. Under them the soffits are timber, so the houses look warm from the sea and white from the air.': 'حواف الطوابق مرسومة مثل موجات طويلة تتحرك من طابق لطابق. وسقوفها من تحت خشب، فتشوف المباني دافية من البحر وبيضة من الجو.',
  'Azure Living seen from the sea: white terraces, palms and a long infinity pool': 'Azure Living من البحر: تراسات بيضة ونخيل ومسبح طويل', 'Three stepped white houses above a beach and turquoise water': 'ثلاث مباني بيضة متدرجة فوق الساحل والماي الفيروزي',
  'Houses': 'المباني', 'Floors': 'الطوابق', '5 and 6': '5 و6', 'Shared pool': 'المسبح المشترك', 'Terrace pools': 'مسابح التراسات', 'One on every upper level': 'واحد بكل طابق علوي', 'Setback per floor': 'تراجع كل طابق',
  'Aerial view of the three houses, the beach and the reef colours': 'منظر جوي للمباني الثلاثة والساحل وألوان البحر', 'The houses turn slightly to follow the shoreline.': 'المباني تلتف شوية حتى تتبع خط الساحل.',
  'Infinity pool running into the horizon, loungers and parasols to one side': 'مسبح يمتد للأفق ويمّه كراسي وشمسيات', 'The shared pool': 'المسبح المشترك', 'Curved terraces with timber soffits above the turquoise pool at golden hour': 'تراسات منحنية بسقوف خشب فوق المسبح بالساعة الذهبية', 'Terraces at golden hour': 'التراسات بالساعة الذهبية', 'The three houses in late sun': 'المباني الثلاثة بشمس العصر', 'Late sun': 'شمس العصر',
  'Azure Living from the sea': 'Azure Living من البحر', 'The sea, the wet stone and the pool lighting all respond to the same sky.': 'البحر والحجر المبلل وضوء المسبح كلهم يتأثرون بنفس السما.', 'Orbit the shoreline and move the sun to see which terraces keep their shade.': 'دور حول الساحل وحرّك الشمس، وشوف أي تراس يبقى بالفي.',
  'Terrace level': 'طابق التراس', 'Third floor of the centre house: three residences behind one continuous terrace.': 'الطابق الثالث من المبنى الوسطي: ثلاث شقق ورا تراس واحد متواصل.', 'Cross-section through the centre house, the pool and the beach': 'مقطع بالمبنى الوسطي والمسبح والساحل', 'Each floor steps back from the sea. The pool sits at the edge of the shelf.': 'كل طابق يرجع عن البحر، والمسبح كاعد على حافة الساحل.',
  'Bright living room open to the sea': 'صالة منوّرة مفتوحة على البحر', 'Bedroom with a sea horizon': 'غرفة نوم بأفق البحر', 'Pale limestone, oak and linen. Nothing in the room is darker than the water.': 'حجر فاتح وبلوط وكتّان. ماكو شي بالغرفة أغمق من البحر.', 'Terrace residence': 'شقة التراس', 'Behind the full width of glass, every main room faces south to the sea.': 'ورا الزجاج بعرضه الكامل، كل غرفة رئيسية تواجه البحر جنوباً.', 'Terrace depth': 'عمق التراس', '3 m plus garden': '3 م ويا الحديقة',

  // The Horizon
  'High-rise tower': 'برج شاهق',
  'A rounded triangle that turns 1.9 degrees on every floor. By the top it has moved through 125 degrees, and no two levels are alike.': 'مثلث بزوايا ناعمة يلتف 1.9 درجة بكل طابق. من يوصل للقمة يكون لافّ 125 درجة، وماكو طابقين متشابهين.',
  'Each floor is wrapped in a white ribbon that is parapet, sunshade and balcony at once. It swells where the terrace needs privacy and thins to a line where the view should win.': 'كل طابق ملفوف بشريط أبيض هو سياج ومظلة وبلكونة بنفس الوقت. يعرض وين ما التراس يحتاج خصوصية، ويصير خط رفيع وين ما الإطلالة أهم.',
  'The glass sits two metres behind the ribbon, so the tower shades itself for most of the day and glows between the bands once the sun is low.': 'الزجاج راجع مترين ورا الشريط، فالبرج يظلل نفسه أغلب النهار، ويضوي بين الأشرطة من تنزل الشمس.',
  'The Horizon at dawn, a twisting white tower above a city in mist': 'The Horizon وقت الفجر، برج أبيض ملتف فوق مدينة بالضباب', 'The Horizon at dawn, standing out of a layer of mist': 'The Horizon وقت الفجر طالع من طبقة ضباب', 'Turn per floor': 'التفاف كل طابق', 'Turn in total': 'الالتفاف الكلي',
  'High aerial view of the twisting tower with streets dissolving in mist': 'منظر جوي للبرج الملتف والشوارع تذوب بالضباب', 'From above, the turn of the plan is visible in the silhouette.': 'من فوق يبيّن التفاف المخطط بشكل البرج.',
  'Ribbon balconies in close-up at dawn': 'بلكونات الأشرطة من قريب وقت الفجر', 'Ribbons at the upper levels': 'الأشرطة بالطوابق العليا', 'Looking up the tower from the street on a clear day': 'البرج من الشارع بيوم صافي', 'From the street': 'من الشارع', 'The tower in full daylight': 'البرج بوضح النهار', 'Midday': 'الظهر',
  'The Horizon from the same viewpoint': 'The Horizon من نفس النقطة', 'Mist is computed from the position of every surface, so it settles in the streets and leaves the tower clear.': 'الضباب محسوب من موقع كل سطح، فيستقر بالشوارع ويخلي البرج واضح.', 'Follow the ribbon up the tower and stop at any floor.': 'امشي ويا الشريط لفوق، ووكّف بأي طابق.',
  'Level 33, and the floors around it': 'الطابق 33 والطوابق اللي حواليه', 'The solid outline is level 33. The fine lines are the ground, 16th, 50th and top floors.': 'الخط الثابت هو الطابق 33. والخطوط الرفيعة هي الأرضي والـ 16 والـ 50 والأخير.', 'Cutaway through the full height of the twisting tower': 'مقطع بكامل ارتفاع البرج الملتف', 'The core stays straight while every slab turns around it.': 'المركز يبقى مستقيم، وكل طابق يلتف حواليه.',
  'Living room in morning light above the city': 'الصالة بضوء الصبح فوق المدينة', 'Marble bathroom with a freestanding tub at the window': 'حمّام مرمر بحوض مستقل يم الشباك', 'An interior study in white oak, plaster and pale marble.': 'دراسة داخلية بالبلوط الأبيض والجص والمرمر الفاتح.', 'Ribbon residence': 'شقة الشريط', 'A third of the floor, with terrace along its whole curved edge.': 'ثلث الطابق، وتراس على طول حافتها المنحنية.', 'Glass line': 'خط الزجاج', 'About 40 m, curved': 'حوالي 40 م، منحني', 'Terrace': 'التراس', '2 m deep, full length': 'عمق 2 م على كامل الطول',

  // Verde Estates
  'Residential compound': 'مجمّع سكني',
  'Ten villas, four garden apartment houses and a club, set around one lake. The landscape was laid out first and the buildings were placed inside it.': 'عشر فلل وأربع عمارات بحدائق ونادي، كلها حول بحيرة وحدة. رسمنا الطبيعة أول، وبعدها حطينا المباني بداخلها.',
  'One lane circles the estate and stays outside it. Everything within the ring is reached on foot, along gravel paths that lead to the water.': 'شارع واحد يلف المجمّع ويبقى برّاه. وكل شي جوّه الحلقة توصله مشي، على ممرات حصو تاخذك للماي.',
  'Villas turn their gardens to the lake and keep fieldstone walls to the lane. The taller apartment houses stand to the north and east, clear of the gardens.': 'الفلل تفتح حدائقها على البحيرة، وتخلي جدران الحجر على الشارع. والعمارات الأعلى واقفة بالشمال والشرق، بعيدة عن الحدائق.',
  'Aerial view of Verde Estates: villas and apartment houses around a lake': 'منظر جوي لـ Verde Estates: فلل وعمارات حول بحيرة', 'The whole estate from the air in morning light': 'المجمّع كله من الجو بضوء الصبح', 'Apartment houses': 'العمارات', '4, six floors each': '4، كل وحدة ست طوابق', 'Two pools, two tennis courts': 'مسبحين وساحتين تنس', 'Inner paths': 'الممرات الداخلية', '8, all car-free': '8، كلها بلا سيارات',
  'The estate seen from directly above': 'المجمّع من فوق مباشرة', 'The estate from directly above.': 'المجمّع من فوق مباشرة.', 'A villa at dusk with its pool and lit living room': 'فيلا وقت المغرب بمسبحها وصالتها المنوّرة', 'Villa and garden at dusk': 'الفيلا والحديقة وقت المغرب', 'The lake at golden hour with the pavilion and apartment houses beyond': 'البحيرة بالساعة الذهبية ووراها الجناح والعمارات', 'The lake pavilion': 'جناح البحيرة', 'Garden apartment house with timber screens and planted balconies': 'عمارة بحواجز خشب وبلكونات مزروعة', 'Garden apartments': 'شقق الحدائق',
  'Seeing the estate in rain is as useful as seeing it in sun: it shows where water, light and people collect.': 'تشوف المجمّع بالمطر مفيد مثل ما تشوفه بالشمس: يبيّنلك وين يتجمّع الماي والضوء والناس.', 'Fly the estate, then drop to a villa garden or the edge of the lake.': 'طير فوق المجمّع، وبعدها انزل لحديقة فيلا أو لحافة البحيرة.',
  'Masterplan': 'المخطط العام', 'Lane outside, footpaths inside, water in the middle.': 'الشارع برّه، والممرات جوّه، والماي بالنص.', 'Cross-section through a villa and its garden': 'مقطع بالفيلا وحديقتها', 'Villa section: living rooms open to the garden, bedrooms cantilever above the terrace.': 'مقطع الفيلا: الصالات تنفتح على الحديقة، وغرف النوم معلّقة فوق التراس.',
  'Living room opening to trees and the lake': 'صالة تنفتح على الشجر والبحيرة', 'Oak kitchen with a travertine island': 'مطبخ بلوط بجزيرة ترافرتين', 'Oak, stacked stone and moss green, taken from the view outside.': 'بلوط وحجر مرصوص وأخضر طحلبي، مأخوذة من المنظر اللي برّه.', 'Lake villa': 'فيلا البحيرة', 'Two floors, garden to the lake, walls to the lane.': 'طابقين، الحديقة على البحيرة والجدران على الشارع.', 'Ground floor': 'الطابق الأرضي', 'Living, kitchen, terrace, pool': 'صالة ومطبخ وتراس ومسبح', 'Upper floor': 'الطابق العلوي', 'Bedrooms in a timber volume': 'غرف نوم بكتلة خشب', 'Pool': 'المسبح',

  // The Signature
  'Apartment interiors': 'تصميم داخلي لشقة',
  'One residence, furnished to the last lamp. It exists only as a model, and you can walk through all of it.': 'شقة وحدة، مفروشة لحد آخر لمبة. موجودة بس كنموذج، وتكدر تمشي بيها كلها.',
  'The plan is a single long room with quieter rooms at each end. Living, dining and kitchen share 14 metres of glass; the bedroom and bath have a façade of their own.': 'المخطط غرفة وحدة طويلة، وبكل طرف غرف أهدأ. الصالة والطعام والمطبخ يتشاركون 14 متر زجاج، وغرفة النوم والحمّام إلهم واجهتهم الخاصة.',
  'Four materials do the work: oak underfoot, walnut for anything you touch, travertine where the room needs weight, and white marble where there is water.': 'أربع مواد تسوي الشغل كله: بلوط تحت رجلك، وجوز لكل شي تلمسه، وترافرتين وين ما الغرفة تحتاج ثقل، ومرمر أبيض وين ما أكو ماي.',
  'Living room of The Signature in afternoon sun with a city view': 'صالة The Signature بشمس العصر وإطلالة المدينة', 'The living room in afternoon sun, looking out over the city': 'الصالة بشمس العصر وتطل على المدينة', 'Rooms': 'الغرف', 'Living, dining, kitchen, bedroom, bath, study': 'صالة، طعام، مطبخ، نوم، حمّام، مكتب', 'Glass': 'الزجاج', '35 m of façade on two sides': '35 م واجهة على جهتين',
  'The furnished residence from directly above with the ceiling removed': 'الشقة المفروشة من فوق بلا سقف', 'The residence with its ceiling lifted off.': 'الشقة والسقف مرفوع عنها.', 'Living room towards the travertine wall': 'الصالة باتجاه جدار الترافرتين', 'Travertine wall and media bench': 'جدار الترافرتين ومنضدة الشاشة', 'Seating group with marble table and curved armchair': 'جلسة بطاولة مرمر وكرسي منحني', 'Seating group': 'الجلسة', 'Marble island and walnut joinery in close-up': 'جزيرة المرمر وخشب الجوز من قريب', 'Marble island, walnut joinery': 'جزيرة مرمر وخشب جوز',
  'The living room from the same viewpoint': 'الصالة من نفس النقطة', 'Lamps, daylight and reflections in the glass are balanced again for each condition.': 'الأضوية وضوء النهار وانعكاس الزجاج يتوازنون من جديد بكل حالة.', 'Start from above, then step inside and look around. Drag to turn your head.': 'ابدي من فوق، وبعدها ادخل وباوع حواليك. اسحب حتى تدير راسك.',
  'Dimensions in metres, taken from the model.': 'القياسات بالمتر، مأخوذة من النموذج.', 'Cutaway model of the furnished residence from above': 'مجسّم مقطوع للشقة المفروشة من فوق', 'The whole residence in one cutaway: every wall, lamp and chair is part of the same model.': 'الشقة كلها بمقطع واحد: كل جدار ولمبة وكرسي جزء من نفس النموذج.',
  'Kitchen with marble island and brass pendants': 'مطبخ بجزيرة مرمر وأضوية نحاس معلّقة', 'Bedroom with a channelled headboard and city view': 'غرفة نوم بإطلالة على المدينة', 'Freestanding tub by the window': 'حوض مستقل يم الشباك', 'The bedroom at night by lamplight': 'غرفة النوم بالليل على ضوء اللمبة', 'Bedroom, night': 'غرفة النوم، بالليل', 'Every room is lit by the same sun, so the time of day agrees from one picture to the next.': 'كل الغرف منوّرة بنفس الشمس، فالوقت متطابق من صورة لصورة.', 'Room by room': 'غرفة غرفة', 'Clear dimensions, wall to wall.': 'القياسات الصافية من الجدار للجدار.',

  // Noir Tower
  'A black prism with one seam of light, drawn from the pavement to the crown. It was designed for the weather most renderings avoid.': 'كتلة سودة بيها خط ضوء واحد، ممدود من الرصيف للقمة. تصمم للجو اللي أغلب الصور المعمارية تتجنبه.',
  'Eight façades lean in and out as they rise, so the tower catches the city differently from every street. Metal blades stand every 75 centimetres and hide the glass from below.': 'ثمن واجهات تميل لجوّه ولبرّه وهي صاعدة، فالبرج يلتقط المدينة بشكل مختلف من كل شارع. وشفرات معدن كل 75 سنتيمتر تخفي الزجاج من تحت.',
  'The seam is the only decoration. On a wet night it doubles in the paving, and the entrance needs no sign.': 'خط الضوء هو الزينة الوحيدة. وبليلة ممطرة ينعكس على الأرض ويصير خطين، والمدخل ما يحتاج أي لافتة.',
  'Noir Tower in the rain at night, a single line of light running up its black façade': 'Noir Tower بالليل والمطر، وخط ضوء واحد صاعد على واجهته السودة', 'Noir Tower in heavy rain with the city lit behind it': 'Noir Tower بمطر غزير والمدينة منوّرة وراه', 'Residential floors': 'الطوابق السكنية', 'Façades': 'الواجهات', '8, all inclined': '8، كلها مايلة', 'Blade spacing': 'المسافة بين الشفرات', 'Seam of light': 'خط الضوء', 'Pavement to crown': 'من الرصيف للقمة',
  'Noir Tower from the air at night in rain': 'Noir Tower من الجو بالليل والمطر', 'From the air the seam crosses the roof and comes down the other side.': 'من الجو، خط الضوء يعبر السطح وينزل من الجهة الثانية.', 'The entrance at night, light reflected in wet paving': 'المدخل بالليل والضوء منعكس على الأرض المبللة', 'Entrance, wet paving': 'المدخل والأرض المبللة', 'Looking up the seam of light from the plaza': 'خط الضوء من الساحة لفوق', 'The seam from below': 'خط الضوء من تحت', 'Metal blades and the light seam in close-up': 'شفرات المعدن وخط الضوء من قريب', 'Blades and seam': 'الشفرات وخط الضوء',
  'Noir Tower from the same viewpoint': 'Noir Tower من نفس النقطة', 'Rain changes three things at once: the air, the ground and the way light travels between them.': 'المطر يغيّر ثلاث أشياء سوا: الهوا، والأرض، والطريقة اللي يتنقل بيها الضوء بينهم.', 'It is raining when you arrive. Clear the sky, or bring the sun up.': 'من توصل تكون الدنيا تمطر. صفّي السما، أو طلّع الشمس.',
  'Level 22, with the ground and roof outlines': 'الطابق 22 ويا حدود الأرض والسطح', 'Two residences per floor. The dashed lines show how far the façades lean.': 'شقتين بكل طابق. الخطوط المتقطعة تبيّن شكد مايلة الواجهات.', 'Cutaway through the full height of Noir Tower': 'مقطع بكامل ارتفاع Noir Tower', 'The roof slope is also the slope of the penthouse ceiling.': 'ميلان السطح هو نفسه ميلان سقف البنتهاوس.',
  'Dark living room with the lit city beyond': 'صالة غامقة والمدينة منوّرة وراها', 'Black stone bathroom with a white tub': 'حمّام حجر أسود بحوض أبيض', 'Black stone, ebony and very little light, so the city does the rest.': 'حجر أسود وأبنوس وضوء قليل كلش، والباقي على المدينة.', 'Half-floor residence': 'شقة نص طابق', 'Two per floor, divided by the core.': 'شقتين بكل طابق، يفصل بينهم المركز.', 'Outlook': 'الإطلالة', 'Three sides': 'ثلاث جهات', 'Façade': 'الواجهة', 'Inclined glass behind blades': 'زجاج مايل ورا الشفرات',
};
