/* MF Index language layer: Arabic (RTL) and English (LTR).
   Nothing here touches the data layer: it translates text that app.js and gulf.js already wrote,
   and flips the document direction. Every original string is kept on the node it came from, so
   switching back to Arabic restores it exactly. */
(function(){
const LSK='lang';
let lang='ar';
try{lang=localStorage.getItem(LSK)==='en'?'en':'ar'}catch(e){}
const EN={
'تحديث الآن':'Refresh now',
'تبديل الوضع الفاتح والداكن':'Toggle light and dark mode',
'جاري جلب الأسعار الحية...':'Fetching live prices…',
'لحظات والأسعار هتظهر.':'Prices will appear in a moment.',
'الأرقام بتحكي':'Numbers tell stories',
'… والذهب والدولار أول حكاية':'… and gold and the dollar are the first story',
'المنحنى فوق الشعار: سعر الذهب اليومي آخر 90 يوم.':'The curve above the logo: the daily gold price over the last 90 days.',
'سعر السوق المحلي':'Local market price',
'السعر العالمي (محسوب)':'Global price (computed)',
'جرام الذهب':'Gold gram,',
'في مصر':'in Egypt',
'أونصة الذهب XAU/USD':'Gold ounce XAU/USD',
'مؤشر MF':'MF Index',
'فرق السوق المحلي عن العالمي':'Local market premium over the global price',
'الجنيه الذهب (8 جرام عيار 21)':'Gold pound (8 grams, 21 karat)',
'بدون مصنعية':'No making charge',
'سعر التجار، بدون مصنعية':'Dealer price, no making charge',
'محسوب، بدون مصنعية':'Computed, no making charge',
'محسوب':'Computed',
'عيار 18 و22 و24 محسوبين من عيار 21 بنسبة النقاء، سعر سوق مش أرخص محل.':'18, 22 and 24 karat are computed from 21 karat by purity: a market price, not the cheapest shop.',
'ذهب أونصة دولار':'Gold ounce',
'جرام 21':'Gram 21',
'دولار / جنيه':'USD / EGP',
'مقارنة':'Compare',
'يومي':'Daily','أسبوعي':'Weekly','شهري':'Monthly',
'3 شهور':'3 months','6 شهور':'6 months','سنة':'1 year','الكل':'All',
'جاري تحميل الشموع...':'Loading candles…',
'السوق المحلي: ذهب عيار 21 (سعر تجار الجرام)':'Local market: 21-karat gold (dealer price per gram)',
'جاري جلب سعر السوق المحلي...':'Fetching the local market price…',
'الحاسبة':'Calculator','ذهب':'Gold','عملات':'Currencies',
'اختار العملة':'Choose a currency',
'الجرامات (بالعيار المختار)':'Grams (at the selected karat)',
'القيمة بالجنيه':'Value in EGP',
'اعكس اتجاه التحويل':'Reverse the conversion direction',
'سعر مرجعي للسوق، مش سعر شراء أو بيع بنك.':'A market reference price, not a bank buy or sell rate.',
'لو كنت اشتريت قبل كده؟ (حاسبة الماضي)':'What if you had bought earlier? (Past purchase calculator)',
'المبلغ بالجنيه':'Amount in EGP',
'تاريخ الشراء':'Purchase date',
'اختار تاريخ من الأزرار السريعة أو من التقويم.':'Pick a date from the quick buttons or the calendar.',
'قبل شهر':'1 month ago','قبل 3 شهور':'3 months ago','قبل 6 شهور':'6 months ago','قبل سنة':'1 year ago',
'بسعر إغلاق، بدون مصنعية':'At the closing price, no making charge',
'اختار تاريخ علشان تشوف النتيجة.':'Pick a date to see the result.',
'اختار تاريخ الشراء الأول (زر سريع فوق، أو التقويم).':'Pick the purchase date first (a quick button above, or the calendar).',
'طريقة الحساب والمصادر':'Method and sources',
'إزاي بنحسب كل رقم، ومن فين جبناه':'How every number is computed, and where it comes from',
'اختار العيار':'Choose the karat',
'مدة الشمعة':'Candle interval',
'آخر شمعة':'Last candle',
'التاجر':'Dealer',
'تدفع لو بتشتري':'You pay (buying)',
'بتاخد لو بتبيع':'You get (selling)',
'لو بتشتري (أحسن سعر)':'Buying (best price)',
'لو بتبيع (أحسن سعر)':'Selling (best price)',
'العالمي المحسوب (نفس اللحظة)':'Computed global price (same moment)',
'سعر مرجعي بدون فرق السوق':'Reference price without the market spread',
'دولار أمريكي':'US dollar','يورو':'Euro','درهم إماراتي':'UAE dirham','ريال سعودي':'Saudi riyal','ريال قطري':'Qatari riyal','ريال عماني':'Omani rial',
'من أول الشهر':'Since month start',
'30 يوم':'30 days','7 أيام':'7 days','اليوم':'Today','أعلى 90 يوم':'90-day high',
'آخر تحديث':'Last updated',
'مش محدّث':'Stale',
'سعر التجار مش متاح':'Dealer price unavailable',
'بنعرض السعر العالمي المحسوب بدل سعر التجار.':'Showing the computed global price instead of the dealer price.',
'الأرقام المحلية بعيدة جداً عن العالمي ومش مقبولة':'The local numbers are too far from the global price and are not accepted',
'السعر العالمي عند المصدر مش متطابق مع حسابنا':'The global price at the source does not match our calculation',
'تعذر جلب السوق المحلي من دليلك دلوقتي':'Could not fetch the local market from Daleelak right now',
'جاري التحديث':'Updating',
'رقم قديم':'Old number',
'تعذّر تحديث السعر دلوقتي':'Could not update the price right now',
'بدون تغير يذكر':'barely changed',
'مفيش بيانات لهذه الفترة':'No data for this period',
'تعذر تحميل مكتبة الرسم':'Could not load the chart library',
'الفرق محتاج سعر العالمي في نفس اللحظة.':'The premium needs the global price at the same moment.',
'الفرق محتاج سعر السوق المحلي.':'The premium needs the local market price.',
'ذهب 21':'Gold 21','دولار':'USD',
'الفرق 11,515 جنيه على 50,000 جنيه':'',
'من':'from','عند':'at',
'Spot الذهب':'Spot gold',
'سعر الشراء ده من عقود COMEX مش Spot':'This purchase price comes from COMEX contracts, not Spot',
'الذهب كسب أكتر':'Gold gained more',
'الدولار كسب أكتر':'The dollar gained more',
'النتيجة':'Result',
'بانتظار الأسعار الحية...':'Waiting for live prices…',
'الفرق':'Difference',
'والتاني بيتحسب منه':'and the other is computed from it'
};
const WS=s=>{const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);return m?[m[1],m[2],m[3]]:['',s,'']};
function tr(s){
  const [a,b,c]=WS(s);
  if(!b)return s;
  if(EN[b]!==undefined)return a+EN[b]+c;
  for(const r of RULES){const mm=b.match(r[0]);if(mm){const v=r[1](mm);if(v!=null)return a+v+c}}
  let out=b;
  for(const p of PHR){if(out.indexOf(p[0])>=0)out=out.split(p[0]).join(p[1])}
  return a+out+c;
}
const RULES=[
[/^عيار (\d+) · ([\d,]+) جنيه$/,m=>'Karat '+m[1]+' · EGP '+m[2]],
[/^عيار (\d+)$/,m=>'Karat '+m[1]],
[/^≈ ([\d,\.]+) جنيه$/,m=>'≈ EGP '+m[1]],
[/^([+−-])([\d,\.]+) جنيه$/,m=>(m[1]==='+'?'+':'−')+'EGP '+m[2]],
[/^([\d,\.]+) جنيه$/,m=>'EGP '+m[1]],
[/^آخر تحديث ([\d:]+\s*(?:صباحاً|مساءً|AM|PM))$/,m=>'Last updated '+m[1]],
[/^آخر تحديث ([\d]{1,2} \p{L}+ \d{4})$/u,m=>'Last updated '+m[1]],
[/^آخر تحديث: (.*) · بتوقيت القاهرة$/,m=>'Last updated: '+m[1]+' · Cairo time'],
[/^آخر إغلاق: (.*) · (.*)$/,m=>'Last close: '+m[1]+' · '+m[2]],
[/^آخر رقم معروف من (.*) — بنحاول تاني تلقائيًا\.$/,m=>'Last known number from '+m[1]+' — retrying automatically.'],
[/^السعر ده من (.*) ومش محدّث\.$/,m=>'This price is from '+m[1]+' and is not current.'],
[/^منذ (\d+) ساعة$/,m=>m[1]+' h ago'],
[/^منذ (\d+) دقيقة$/,m=>m[1]+' min ago'],
[/^الجرام ([\d,]+) جنيه، بدون مصنعية\.$/,m=>'The gram is EGP '+m[1]+', no making charge.'],
[/^اختار العيار من فوق الأول\.$/,()=>'Choose the karat above first.'],
[/^اختار تاريخ بين (.*) والنهاردة\.$/,m=>'Pick a date between '+m[1]+' and today.'],
[/^التاريخ متظبط على (.*)\. اكتب المبلغ بالجنيه علشان نحسب النتيجة\.$/,m=>'The date is set to '+m[1]+'. Type the amount in EGP to see the result.'],
[/^تاريخ الشراء: (.*)$/,m=>'Purchase date: '+m[1]],
[/^المبلغ \((.*)\)$/,m=>'Amount ('+(EN[m[1]]||m[1])+')'],
[/^1 (.*) = ([\d,\.]+) جنيه$/,m=>'1 '+(EN[m[1]]||m[1])+' = EGP '+m[2]],
[/^عمره (\d+) ساعة$/,m=>'is '+m[1]+' hours old'],
[/^عمره (\d+) دقيقة$/,m=>'is '+m[1]+' minutes old'],
[/^جزء من الأرقام من ملف محفوظ(.*)$/,m=>'Part of the numbers come from a saved file'+m[1]],
[/^مش محدّث · آخر تحديث (.*)$/,m=>'Stale · updated '+m[1]],
[/^مش محدّث · (.*)$/,m=>'Stale · '+tr(m[1])],
[/^من (?!أول)(.*)$/,m=>(/^[\d]/.test(m[1])?'Since ':'from ')+m[1]],
[/^عند (.*)$/,m=>'at '+m[1]],
[/^فرق ([\d,\.]+) لصالح (الذهب|الدولار)$/,m=>'Gap '+m[1]+' in favour of '+(m[2]==='الذهب'?'gold':'the dollar')],
[/^100 جنيه في (الذهب|الدولار)$/,m=>'EGP 100 in '+(m[1]==='الذهب'?'gold':'the dollar')],
[/^اشتريت ([\d,\.]+)\$ بسعر ([\d,\.]+) \|$/,m=>'Bought $'+m[1]+' at '+m[2]+' |'],
[/^اشتريت ([\d,\.]+) جرام بسعر ([\d,]+) للجرام يوم (.*) \|$/,m=>'Bought '+m[1]+' grams at EGP '+m[2]+' per gram on '+m[3]+' |'],
[/^الفرق ([\d,]+) جنيه على ([\d,]+) جنيه$/,m=>'Difference EGP '+m[1]+' on EGP '+m[2]],
[/^ذهب عيار (\d+) \(محسوب من (COMEX|Spot الذهب)\)$/,m=>'Gold karat '+m[1]+' (computed from '+(m[2]==='COMEX'?'COMEX':'Spot gold')+')'],
[/^\((\d{1,2} \p{L}+ \d{4})؛ الـSpot الحقيقي عندنا بيبدأ (\d{1,2} \p{L}+ \d{4})\)\. المقارنة بسعر النهاردة — وهو Spot — بتبقى بين مصدرين مختلفين\.$/u,
 m=>'('+m[1]+'; our real Spot series starts '+m[2]+'). Comparing with today price — which is Spot — means comparing two different sources.'],
[/^(-?[\d,\.]+%)( \(أسبوع\)| \(شهر\))$/,m=>m[1]+(m[2]===' (أسبوع)'?' (week)':' (month)')],
[/^الشموع مش مرسومة دلوقتي\. (.*)$/,m=>'Candles are not drawn right now. '+m[1]],
[/^آخر قراءة وصلت من (.*) كانت الساعة (.*)$/,m=>'The last reading from '+m[1]+' arrived at '+m[2]],
[/^مفيش قراءة من (.*) وصلت$/,m=>'No reading from '+m[1]+' has arrived'],
[/^وأقدم من (.*) (ساعة|ساعات)، فمش بنعرضها كأنها حالية$/,m=>'and it is older than '+m[1]+' hours, so it is not shown as current'],
[/^وفي نسخة محفوظة على جهازك من غير وقت مسجل، فمش بنعرضها لأننا مش عارفين عمرها$/,()=>'and there is a copy saved on your device with no recorded time, so it is not shown because its age is unknown'],
[/^ولا نسخة محفوظة نعتمد عليها، فمش بنعرض حاجة$/,()=>'and there is no saved copy to rely on, so nothing is shown']
];
const PHR=[
['جرام 21 العالمي','The global 21-karat gram'],
['الأونصة ÷ 31.1035 × الدولار × (21 ÷ 24)','the ounce ÷ 31.1035 × the dollar × (21 ÷ 24)'],
['ده حسابنا، مش سعر رسمي من البنك.','That is our own calculation, not an official bank rate.'],
['الجنيه الذهب = 8 × سعر الجرام المعروض.','The gold pound = 8 × the gram price shown.'],
['شموع الجرام والمقارنة محسوبة من Spot الذهب والدولار اليومي.','The gram and comparison candles are computed from Spot gold and the daily dollar.'],
['الأرقام بالتفصيل','The numbers in detail'],
['الأونصة: أعلى 90 يوم','The ounce: 90-day high'],
['دولار يوم','USD on'],
['، وأقل سعر','and the lowest price'],
['الاتنين من عقود COMEX مش Spot.','Both are from COMEX contracts, not Spot.'],
['من أول الشهر','Since the start of the month'],
['، وآخر 30 يوم','and the last 30 days'],
['الجرام المحسوب','The computed gram'],
['في 30 يوم، وده حاصل ضرب الذهب (','over 30 days, which is gold ('],
[') في الدولار (',') multiplied by the dollar ('],
['). والجنيه الذهب','). And the gold pound'],
['جنيه.','EGP.'],
['الرسم','The chart'],
['Spot الذهب اليومي من xaus.com، وقبل 24 نوفمبر 2026 من عقود COMEX.','Daily Spot gold from xaus.com, and before 24 November 2026 from COMEX contracts.'],
['الافتتاح = إغلاق اليوم السابق، والمصدر مش بيوفر افتتاح.','The open = the previous close, because the source does not provide an open.'],
['سطر O/H/L/C اللي فوق الشارت لآخر شمعة بس. العلامات (أعلى/أدنى/أكبر حركة) محسوبة من الشموع الظاهرة، مش أخبار.','The O/H/L/C line above the chart is for the last candle only. The markers (high/low/biggest move) are computed from the visible candles, not from news.'],
['المحلي والعالمي','Local and global'],
['«السوق المحلي» = أحسن سعر شراء عند التجار لعيار 21، والعيارات التانية بنسبة النقاء.','Local market = the best dealer buying price for 21 karat; the other karats are scaled by purity.'],
['«العالمي المحسوب» = الأونصة ÷ 31.1035 × الدولار × (العيار ÷ 24)، بدون مصنعية.','Computed global = the ounce ÷ 31.1035 × the dollar × (karat ÷ 24), with no making charge.'],
['السوق المحلي والتجار','The local market and the dealers'],
['دليلك (getdaleelak.com)، سعر تجار للجرام بدون مصنعية ولا دمغة، وسعر المحل ممكن يختلف.','Daleelak (getdaleelak.com): a dealer price per gram with no making charge and no stamp, and a shop price can differ.'],
['فرق الشراء عن العالمي النهاردة','The buying premium over the global price today'],
['، ومتوسط آخر 30 يوم','and the average of the last 30 days'],
['(أدنى','(lowest'],
['وأعلى','and highest'],
['آخر ملاحظة من المصدر','The last reading from the source'],
['حاسبة العملات','Currency calculator'],
['الدولار هو رقم الدولار اللي فوق، والخليج سعر متقاطع معاه من نفس قراءة المصدر، ودي أسعار سوق مش سعر البنك المركزي المنشور.','The dollar is the dollar figure above, and the Gulf rates are cross rates against it from the same source reading. These are market rates, not the published central bank rate.'],
['الصندوق اللي بتكتب فيه هو المصدر والتاني بيتحسب منه، فمفيش انزلاق في الرجوع.','The box you type in is the source and the other one is computed from it, so a round trip cannot drift.'],
['حاسبة الماضي','Past purchase calculator'],
['بسعر إغلاق اليوم المختار: ذهب Spot من xaus.com + الدولار اليومي من Frankfurter، والقيمة بسعر العالم المحسوب.','At the closing price of the chosen day: Spot gold from xaus.com plus the daily dollar from Frankfurter, valued at the computed global price.'],
['قبل 24 نوفمبر 2026 الشموع من عقود COMEX، والنتيجة بتقول كده لو التاريخ قبل الحد ده.','Before 24 November 2026 the candles are from COMEX contracts, and the result says so when the date is before that boundary.'],
['بدون مصنعية ولا رسوم، واللي حصل في الماضي مش ضمان للمستقبل.','No making charge and no fees, and what happened in the past is no guarantee of the future.'],
['مصادر البيانات','Data sources'],
['أونصة الذهب اللحظية: gold-api.com.','Live gold ounce: gold-api.com.'],
['الدولار: ExchangeRate-API.','The dollar: ExchangeRate-API.'],
['الدولار اليومي: Frankfurter، متوسط مرجّح لأسعار 23 بنك مركزي، والبنك المركزي المصري واحد منهم، مش سعره الرسمي لوحده.','The daily dollar: Frankfurter, a weighted average of 23 central banks, the Central Bank of Egypt among them, not its official rate alone.'],
['شموع الذهب: Spot الذهب XAU/USD من xaus.com، يومية، والافتتاح = إغلاق اليوم السابق، وما قبل 24 نوفمبر 2026 محسوب من عقود COMEX.','Gold candles: Spot gold XAU/USD from xaus.com, daily, the open = the previous close, and anything before 24 November 2026 is computed from COMEX contracts.'],
['سعر السوق المحلي: دليلك (getdaleelak.com)، سعر تجار للجرام بدون مصنعية ولا دمغة.','Local market price: Daleelak (getdaleelak.com), a dealer price per gram with no making charge and no stamp.'],
['أسعار العملات في المحوّل: نفس مصدر الدولار (ExchangeRate-API)، أسعار سوق مش سعر البنك المركزي المنشور.','Converter rates: the same source as the dollar (ExchangeRate-API), market rates rather than the published central bank rate.'],
['حالات السوق','Market states'],
['الذهب مقفول من السبت 12 صباحًا للاثنين 1 صباحًا: الرقم آخر إغلاق، والشيب اللي جنبه بيقول تاريخ آخر تحديث ليه.','Gold is closed from Saturday 12 AM to Monday 1 AM: the figure is the last close, and the chip beside it gives the date it was last updated.'],
['الصرف مقفول من السبت 12 صباحًا لبداية الاثنين: الرقم آخر قراءة، والشيب اللي جنبه بيقول وقتها.','Foreign exchange is closed from Saturday 12 AM to the start of Monday: the figure is the last reading, and the chip beside it gives its time.'],
['تنبيه','Notice'],
['الأسعار مرجعية، مش عروض بيع، ومش نصيحة استثمارية.','Prices are for reference, not offers to sell, and not investment advice.'],
['إزاي بنحسب','How we compute']
];
const METHOD_AR="\n\n        <h3>إزاي بنحسب</h3>\n        <ul>\n          <li>جرام 21 العالمي = الأونصة ÷ 31.1035 × الدولار × (21 ÷ 24). ده حسابنا، مش سعر رسمي من البنك.</li>\n          <li>الجنيه الذهب = 8 × سعر الجرام المعروض.</li>\n          <li>شموع الجرام والمقارنة محسوبة من Spot الذهب والدولار اليومي.</li>\n        </ul>\n\n        <h3>الأرقام بالتفصيل</h3>\n        <ul>\n          <li>الأونصة: أعلى 90 يوم <span id=\"m_hi90\">—</span> دولار يوم <span id=\"m_hi90d\">—</span>، وأقل سعر <span id=\"m_lo90\">—</span> دولار يوم <span id=\"m_lo90d\">—</span>. الاتنين من عقود COMEX مش Spot.</li>\n          <li>من أول الشهر <span id=\"m_mtd\">—</span>، وآخر 30 يوم <span id=\"m_oz30\">—</span>.</li>\n          <li>الجرام المحسوب <span id=\"m_gram30\">—</span> في 30 يوم، وده حاصل ضرب الذهب (<span id=\"m_oz30b\">—</span>) في الدولار (<span id=\"m_usd30\">—</span>). والجنيه الذهب <span id=\"m_poundD\">—</span> جنيه.</li>\n        </ul>\n\n        <h3>الرسم</h3>\n        <ul>\n          <li>Spot الذهب اليومي من xaus.com، وقبل 24 نوفمبر 2026 من عقود COMEX.</li>\n          <li>الافتتاح = إغلاق اليوم السابق، والمصدر مش بيوفر افتتاح.</li>\n          <li>سطر O/H/L/C اللي فوق الشارت لآخر شمعة بس. العلامات (أعلى/أدنى/أكبر حركة) محسوبة من الشموع الظاهرة، مش أخبار.</li>\n        </ul>\n\n        <h3>المحلي والعالمي</h3>\n        <ul>\n          <li>«السوق المحلي» = أحسن سعر شراء عند التجار لعيار 21، والعيارات التانية بنسبة النقاء.</li>\n          <li>«العالمي المحسوب» = الأونصة ÷ 31.1035 × الدولار × (العيار ÷ 24)، بدون مصنعية.</li>\n        </ul>\n\n        <h3>السوق المحلي والتجار</h3>\n        <ul>\n          <li>دليلك (getdaleelak.com)، سعر تجار للجرام بدون مصنعية ولا دمغة، وسعر المحل ممكن يختلف.</li>\n          <li>فرق الشراء عن العالمي النهاردة <span id=\"m_gapToday\">—</span>، ومتوسط آخر 30 يوم <span id=\"m_gapAvg\">—</span> (أدنى <span id=\"m_gapMin\">—</span> وأعلى <span id=\"m_gapMax\">—</span>).</li>\n          <li>آخر ملاحظة من المصدر <span id=\"m_locAt\">—</span>.</li>\n        </ul>\n\n        <h3>حاسبة العملات</h3>\n        <ul>\n          <li>الدولار هو رقم الدولار اللي فوق، والخليج سعر متقاطع معاه من نفس قراءة المصدر، ودي أسعار سوق مش سعر البنك المركزي المنشور.</li>\n          <li>الصندوق اللي بتكتب فيه هو المصدر والتاني بيتحسب منه، فمفيش انزلاق في الرجوع.</li>\n        </ul>\n\n        <h3>حاسبة الماضي</h3>\n        <ul>\n          <li>بسعر إغلاق اليوم المختار: ذهب Spot من xaus.com + الدولار اليومي من Frankfurter، والقيمة بسعر العالم المحسوب.</li>\n          <li>قبل 24 نوفمبر 2026 الشموع من عقود COMEX، والنتيجة بتقول كده لو التاريخ قبل الحد ده.</li>\n          <li>بدون مصنعية ولا رسوم، واللي حصل في الماضي مش ضمان للمستقبل.</li>\n        </ul>\n\n        <h3>مصادر البيانات</h3>\n        <ul>\n          <li>أونصة الذهب اللحظية: gold-api.com.</li>\n          <li>الدولار: ExchangeRate-API.</li>\n          <li>الدولار اليومي: Frankfurter، متوسط مرجّح لأسعار 23 بنك مركزي، والبنك المركزي المصري واحد منهم، مش سعره الرسمي لوحده.</li>\n          <li>شموع الذهب: Spot الذهب XAU/USD من xaus.com، يومية، والافتتاح = إغلاق اليوم السابق، وما قبل 24 نوفمبر 2026 محسوب من عقود COMEX.</li>\n          <li>سعر السوق المحلي: دليلك (getdaleelak.com)، سعر تجار للجرام بدون مصنعية ولا دمغة.</li>\n          <li>أسعار العملات في المحوّل: نفس مصدر الدولار (ExchangeRate-API)، أسعار سوق مش سعر البنك المركزي المنشور.</li>\n        </ul>\n\n        <h3>حالات السوق</h3>\n        <ul>\n          <li>الذهب مقفول من السبت 12 صباحًا للاثنين 1 صباحًا: الرقم آخر إغلاق، والشيب اللي جنبه بيقول تاريخ آخر تحديث ليه.</li>\n          <li>الصرف مقفول من السبت 12 صباحًا لبداية الاثنين: الرقم آخر قراءة، والشيب اللي جنبه بيقول وقتها.</li>\n        </ul>\n\n        <h3>تنبيه</h3>\n        <ul>\n          <li>الأسعار مرجعية، مش عروض بيع، ومش نصيحة استثمارية.</li>\n        </ul>\n\n      ";
const METHOD_EN="\n        <h3>How we compute</h3>\n        <ul>\n          <li>The global 21-karat gram = the ounce ÷ 31.1035 × the dollar × (21 ÷ 24). That is our own calculation, not an official bank rate.</li>\n          <li>The gold pound = 8 × the gram price shown.</li>\n          <li>The gram and comparison candles are computed from Spot gold and the daily dollar.</li>\n        </ul>\n\n        <h3>The numbers in detail</h3>\n        <ul>\n          <li>The ounce: 90-day high <span id=\"m_hi90\">—</span> USD on <span id=\"m_hi90d\">—</span>, and the lowest price <span id=\"m_lo90\">—</span> USD on <span id=\"m_lo90d\">—</span>. Both are from COMEX contracts, not Spot.</li>\n          <li>Since the start of the month <span id=\"m_mtd\">—</span>, and the last 30 days <span id=\"m_oz30\">—</span>.</li>\n          <li>The computed gram <span id=\"m_gram30\">—</span> over 30 days, which is gold (<span id=\"m_oz30b\">—</span>) multiplied by the dollar (<span id=\"m_usd30\">—</span>). And the gold pound <span id=\"m_poundD\">—</span> EGP.</li>\n        </ul>\n\n        <h3>The chart</h3>\n        <ul>\n          <li>Daily Spot gold from xaus.com, and before 24 November 2026 from COMEX contracts.</li>\n          <li>The open = the previous close, because the source does not provide an open.</li>\n          <li>The O/H/L/C line above the chart is for the last candle only. The markers (high/low/biggest move) are computed from the visible candles, not from news.</li>\n        </ul>\n\n        <h3>Local and global</h3>\n        <ul>\n          <li>Local market = the best dealer buying price for 21 karat; the other karats are scaled by purity.</li>\n          <li>Computed global = the ounce ÷ 31.1035 × the dollar × (karat ÷ 24), with no making charge.</li>\n        </ul>\n\n        <h3>The local market and the dealers</h3>\n        <ul>\n          <li>Daleelak (getdaleelak.com): a dealer price per gram with no making charge and no stamp, and a shop price can differ.</li>\n          <li>The buying premium over the global price today <span id=\"m_gapToday\">—</span>, and the average of the last 30 days <span id=\"m_gapAvg\">—</span> (lowest <span id=\"m_gapMin\">—</span> and highest <span id=\"m_gapMax\">—</span>).</li>\n          <li>The last reading from the source <span id=\"m_locAt\">—</span>.</li>\n        </ul>\n\n        <h3>Currency calculator</h3>\n        <ul>\n          <li>The dollar is the dollar figure above, and the Gulf rates are cross rates against it from the same source reading. These are market rates, not the published central bank rate.</li>\n          <li>The box you type in is the source and the other one is computed from it, so a round trip cannot drift.</li>\n        </ul>\n\n        <h3>Past purchase calculator</h3>\n        <ul>\n          <li>At the closing price of the chosen day: Spot gold from xaus.com plus the daily dollar from Frankfurter, valued at the computed global price.</li>\n          <li>Before 24 November 2026 the candles are from COMEX contracts, and the result says so when the date is before that boundary.</li>\n          <li>No making charge and no fees, and what happened in the past is no guarantee of the future.</li>\n        </ul>\n\n        <h3>Data sources</h3>\n        <ul>\n          <li>Live gold ounce: gold-api.com.</li>\n          <li>The dollar: ExchangeRate-API.</li>\n          <li>The daily dollar: Frankfurter, a weighted average of 23 central banks, the Central Bank of Egypt among them, not its official rate alone.</li>\n          <li>Gold candles: Spot gold XAU/USD from xaus.com, daily, the open = the previous close, and anything before 24 November 2026 is computed from COMEX contracts.</li>\n          <li>Local market price: Daleelak (getdaleelak.com), a dealer price per gram with no making charge and no stamp.</li>\n          <li>Converter rates: the same source as the dollar (ExchangeRate-API), market rates rather than the published central bank rate.</li>\n        </ul>\n\n        <h3>Market states</h3>\n        <ul>\n          <li>Gold is closed from Saturday 12 AM to Monday 1 AM: the figure is the last close, and the chip beside it gives the date it was last updated.</li>\n          <li>Foreign exchange is closed from Saturday 12 AM to the start of Monday: the figure is the last reading, and the chip beside it gives its time.</li>\n        </ul>\n\n        <h3>Notice</h3>\n        <ul>\n          <li>Prices are for reference, not offers to sell, and not investment advice.</li>\n        </ul>\n";
const hooks=[];
const origText=new WeakMap(),origAttr=new WeakMap();
const ATTRS=['aria-label','placeholder','title','content'];
let busy=false;
function applyText(n){
  let o=origText.get(n);if(o===undefined){o=n.data;origText.set(n,o)}
  const w=lang==='en'?tr(o):o;
  if(n.data!==w)n.data=w;
}
function applyEl(el){
  let m=origAttr.get(el);if(!m){m={};origAttr.set(el,m)}
  for(const a of ATTRS){
    if(!el.hasAttribute(a))continue;
    if(m[a]===undefined)m[a]=el.getAttribute(a);
    const v=lang==='en'?tr(m[a]):m[a];
    if(el.getAttribute(a)!==v)el.setAttribute(a,v);
  }
}
function walk(node){
  if(!node)return;
  if(node.nodeType===3){applyText(node);return}
  if(node.nodeType!==1)return;
  if(node.hasAttribute('data-noi18n'))return;
  applyEl(node);
  for(let c=node.firstChild;c;c=c.nextSibling)walk(c);
}
function paintMethod(){
  const b=document.getElementById('mbody');
  if(b)b.innerHTML=lang==='en'?METHOD_EN:METHOD_AR;
  const s=document.querySelector('#method summary');
  if(s)s.setAttribute('aria-label',lang==='en'?'Method and sources':'طريقة الحساب والمصادر');
}
function paintSwitch(){
  const b=document.getElementById('lang');
  if(!b)return;
  b.textContent=lang==='en'?'العربية':'English';
  b.setAttribute('aria-label',lang==='en'?'Switch to Arabic':'Switch to English');
  b.setAttribute('title',lang==='en'?'Switch to Arabic':'Switch to English');
}
function setLang(l){
  lang=l==='en'?'en':'ar';
  try{localStorage.setItem(LSK,lang)}catch(e){}
  const h=document.documentElement;
  h.lang=lang;h.dir=lang==='en'?'ltr':'rtl';
  const md=document.querySelector('meta[name=description]');
  if(md)md.setAttribute('content',lang==='en'
    ?'Gold and dollar prices in Egypt with daily, weekly and monthly candles. MF Index: numbers tell stories.'
    :'أسعار الذهب والدولار في مصر مع شموع يومية وأسبوعية وشهرية. MF Index: الأرقام بتحكي.');
  paintMethod();walk(document.body);paintSwitch();
  for(const f of hooks){try{f(lang)}catch(e){}}
  walk(document.body);paintSwitch();
}
function init(){
  const h=document.documentElement;
  h.lang=lang;h.dir=lang==='en'?'ltr':'rtl';
  paintMethod();
  const b=document.getElementById('lang');
  if(b)b.addEventListener('click',()=>setLang(lang==='en'?'ar':'en'));
  paintSwitch();
  if(lang==='en')walk(document.body);
  const mo=new MutationObserver(muts=>{
    if(busy)return;busy=true;
    try{
      for(const m of muts){
        if(m.type==='characterData')applyText(m.target);
        else if(m.type==='attributes')applyEl(m.target);
        else for(const n of m.addedNodes){if(n.nodeType===3)applyText(n);else if(n.nodeType===1)walk(n)}
      }
    }finally{busy=false}
  });
  mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  window.__i18nReady=true;
}
window.I18N={get lang(){return lang},dir:()=>lang==='en'?'ltr':'rtl',t:tr,setLang,onChange:f=>hooks.push(f)};
init();
})();
