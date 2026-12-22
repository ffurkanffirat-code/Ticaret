export type GameJokeKey =
  | 'monopoly'
  | 'okey'
  | 'okey101'
  | 'tavla'
  | 'dama'
  | 'satranc'
  | 'adamasmaca'
  | 'xox'
  | 'bulmaca'
  | 'cizbil'
  | 'uno'
  | 'bingo'
  | 'kelimeoyunu'
  | 'spaceteam'
  | 'kelimelik'
  | 'king'
  | 'tabu'
  | 'yahtzee'
  | 'amongus'
  | 'yugioh'
  | 'ticaret'
  | 'genel';

export const GAME_JOKE_LABELS: Record<GameJokeKey, string> = {
  monopoly: 'Karadeniz Monopoly',
  okey: 'Klasik Okey',
  okey101: '101 Okey',
  tavla: 'Tavla',
  dama: 'Türk Daması',
  satranc: 'Satranç',
  adamasmaca: 'Adam Asmaca',
  xox: 'X-O-X',
  bulmaca: 'Kelime Bulmaca',
  cizbil: 'Çiz & Bil',
  uno: 'UNO',
  bingo: 'Bingo (Tombala)',
  kelimeoyunu: 'Kelime Oyunu',
  spaceteam: 'Uzay Takımı',
  kelimelik: 'Kelimelik',
  king: 'King & Rıfkı',
  tabu: 'Tabu',
  yahtzee: 'Yahtzee',
  amongus: 'Aramızda',
  yugioh: 'Düello Kartları',
  ticaret: 'Gerçek Hayat Ticaret',
  genel: 'Oyun Kahvesi',
};

export const GAME_JOKES: Record<GameJokeKey, string[]> = {
  monopoly: [
    'Uşağum bu tapuyu almadan önce çayını soğutma, kiraya zam gelirse benden bilme!',
    'Çift zar attın da gözün aydın! İkinci çiftte nezarette çay ısmarlarsın artık!',
    'Uzungöl tapusunu kaptıran akşam evde fındık ayıklar, demedi deme!',
    'İflas etmek ayıp değil, Rize’de çaysız kalmak ayıp!',
    'Sümela’ya otel diktin maşallah, bari manzaradan indirim yap hemşehrilerine!',
    'Vergi dairesi yine kapıya dayandı, cüzdanı saklasan da yakalar!',
    'Kasa bugün bonkör ama rakiplerin gözü senin parsellerde, uyanık ol!',
    'Pazarlıkta Temel gibi olma: "Üç lira verem, beş lira alam" dersen kimse satmaz!',
    'Tebrikler, başlangıçtan geçtin! Ama bu maaş iki kira ödemeden biter bilesin!',
  ],
  okey: [
    'Istakaya taş dizerken mühendis gibi hesap yaptın, bir okey gelmedi diye yıkılma!',
    'Taşı yere vurup masayı kırma uşağum, alt tarafı elden bitiyorlar!',
    'Okey sende saklı değilse bile yüzünden belli, gülme artık!',
    'Perleri ayır dedik, komşunun taşıyla da mı işin var?',
    'Çifte gitmek cesaret ister, hele okey sağındayken tam macera!',
    'Bu taşla değil bitmek, çay ocağından sipariş bile alamazsın!',
    'Sahte okeyi gerçek sanıp sakladıysan, şimdiden çayları söyle!',
    'Klasik okeyde şans yüzde elli, yanındaki arkadaşa bakıp gülümsemek yüzde elli!',
    'Atacağın taşı üç kere çevirdin, taş bile başı döndü garibim!',
  ],
  okey101: [
    'Yüz biri açamayan masada sessizce çay yudumlar, hiç üstüne alınma!',
    'Beş tane per yapıp toplamı yüz etmiyorsa, matematik öğretmenin ağlıyordur!',
    'Katlamalıda rakip yüz kırkla açarsa, sen de derin bir nefes al!',
    'İşlek taş atıp rakibi sevindirme uşağum, o taş altından kıymetli!',
    'Elinde iki tane kırmızı on üç var, ama hepsi tek başına dert yanıyor!',
    'Çift açmaya niyetlendin de yedinci çift ne zaman gelecek merak ettim!',
    'Seri mi yapıyorsun, koleksiyon mu? Yüz bir bekliyor seni!',
    'Ceza yememek için taşları iki kere say, bir kere unutursan yandın!',
    'Masanın kralı açmak değil, az cezayla günü kurtarmaktır!',
  ],
  tavla: [
    'Şeş beş geldi mi masa susar, düşeş geldi mi kahvede bayram olur!',
    'Zarı avucunda ısıtıp attın da, yine hep yek geldi be kardeş!',
    'Kapı almayı unutursan rakip elini kolunu sallaya sallaya evine gider!',
    'Mars olmak ayıp değil ama koltuk altında tavlayla gezmek biraz zor!',
    'Kırık pulun içeride beklerken dışarıda horon tepme!',
    'Bu zar hileli diyorsun ama her kötü zarı ben değil sen atıyorsun!',
    'İki iki geldi, dört kapı birden mi alacaksın, yoksa kendi evini mi şaşıracaksın?',
    'Tavlanın ustası zarı değil, sabrı kontrol eder! Tabi düşeş de fena olmaz!',
    'Bir pulun açık kaldı, rakip şahin gibi bakıyor, benden uyarması!',
  ],
  dama: [
    'Üç taş yedirip bir dama almak da sanattır ama önce taşlarını koru!',
    'Türk damasında geri adım yok, ileri bakıp hamle yap uşağum!',
    'Dama oldun maşallah, artık tahtada şimşek gibi gezersin!',
    'Bir an daldın, rakip bütün sırayı süpürüp geçti!',
    'Çapraz gitmeye kalkma, bu satranç değil Türk daması!',
    'Son taşla oyun çeviren efsanedir, umudunu hiç kaybetme!',
    'Zorunlu yeme kuralı yüzünden bazen en sevdiğin taşı kurban verirsin!',
    'Tahtaya uzun uzun baktın, bari hamle yapınca pişman olma!',
  ],
  satranc: [
    'Atı L çizdirecem derken veziri unuttun, gözün aydın!',
    'Rok atıp şahı sakladın ama kalen hala tatilde!',
    'Piyonları önden sürüp şahı yapayalnız bırakma, üşür garibim!',
    'Vezir feda ediyorsan büyük ustasın, yanlışlıkla kaptırdıysan bizden saklama!',
    'Şah mat demeden önce çayını karıştır, heyecan yapma!',
    'Fil çaprazda pusuya yatmış, senin en değerli taşını bekliyor!',
    'Üç hamle sonrasını düşünüyorsun ama rakip ilk hamlede seni şaşırttı!',
    'Pat yapıp beraberliğe razı olmak da bazen büyük zaferdir!',
  ],
  adamasmaca: [
    'Sesli harfleri bitirdin, hala kelimenin yarısı çizgi çizgi!',
    'Her seferinde önce A ile E deniyorsun, bari bir kere de Ğ dene şaşırsın!',
    'İki canın kaldı, yanlış harfe basarsan çöp adamın keyfi kaçar!',
    'Kelime burnunun ucunda ama beyin şu an çay molasında!',
    'Bir harf bile bazen her şeyi değiştirir, tıpkı çayda şeker gibi!',
    'Sessiz harflerle mücadele etmek Karadeniz yağmurunda şemsiyesiz yürümek gibi!',
    'Son anda bulursan kahraman olursun, bulamazsan yenisini açarız ne olacak!',
    'Bu harfi söylemeden önce iki kere düşün, ipte yer kalmadı!',
  ],
  xox: [
    'Ortayı kaptıran genelde maçı kovalamaya başlar, aklında olsun!',
    'Üç karelik tahtada bu kadar strateji kuranı ben ilk kez görüyorum!',
    'Çaprazı görmediysen gözlüklerin çay buharından sislenmiş demektir!',
    'Berabere bitti yine, X ile O birbirini kıramadı!',
    'Köşeden başlayıp tuzak kurdun ama rakip de boş değil!',
    'Hızlı oynayan kazanır ama dikkatsiz oynayan çabuk güler!',
    'Tek hamleyle hem savunma hem saldırı yap da görelim ustalığını!',
  ],
  bulmaca: [
    'Gazete köşesinde bulmaca çözen dedeler bile bu kelimeye şapka çıkarır!',
    'İpucunu okumadan tahmin edersen alnından öperim!',
    'Bir harf eksik kaldı, kesin en kolay harftir!',
    'Sözlük gibi adamsın maşallah, devam et!',
    'Bu kelimenin anlamını biliyorsan kültür ödülü senin hakkın!',
    'Zorlandığında ipucuna göz kırp, kimse görmez!',
    'Türkçe ne güzel dil be, her kelimeden yeni bir sürpriz çıkıyor!',
    'Çayı yudumladıkça harfler yerine oturmaya başlar!',
  ],
  cizbil: [
    'Bu çizdiğin kedi mi, yoksa Trabzon’dan kaçan hamsi mi?',
    'Fırçayı biraz yavaş sür uşağum, millet ne çizdiğini tahmin etmeye çalışıyor!',
    'Sanat eseri değil ama yine de alkışı hak etti!',
    'İpucuna bakmadan bilirsen kahvede madalya takarız!',
    'Çizim biraz soyut olmuş, Picasso görse kıskanırdı!',
    'Süre azalıyor, iki çizgi daha at belki biri doğru bilir!',
    'Doğru tahmini yapıştıran puanı kaptı, helal olsun!',
    'Kelebek çiz dedik, helikopter çizdin ama yine de bildiler!',
  ],
  uno: [
    'Artı dört yediyse yüzün kızarır ama gülümse uşağum, çay benden!',
    'UNO demeyi unutursan iki kart daha kucaklarsın, haberin ola!',
    'Yön değiştirince bütün masa şaşırdı, hamsi sürüsü gibi döndük!',
    'Elinde tek kart kaldı diye horon tepme, şimdi sana kırmızı artı iki gelir!',
    'Bu masada en tehlikeli renk sarı değil, rakibin sinsi gülümsemesi!',
  ],
  bingo: [
    'Torbadan doksan çıktı, bütün köy nefesini tuttu!',
    'Birinci çinko geldi mi çaylar tazelenir, tombala geldi mi halay başlar!',
    'Bu taşların arası ne kadar uzak, kırk iki beklerken sakallarım uzadı!',
    'Yılbaşı gecesi gibi heyecan var ama hamsi tava da eksik olmasın!',
    'Bir tek numara kaldı, gözlerini kırpmadan kartına bak uşağum!',
  ],
  kelimeoyunu: [
    'Harf alayım dedin, stüdyonun ışıkları titredi da!',
    'Süre bitmeden bas butona, çay soğursa puan da soğur!',
    'Bu kelimeyi bilirsen Ali İhsan gibi alkışlayacağız seni!',
    'On harfliyi harf almadan çözersen kahvede büstünü dikeriz!',
    'Beyin fırtınası Karadeniz poyrazından hızlı esiyor maşallah!',
  ],
  spaceteam: [
    'Hamsi motorunu kapat, yayla kalkanını aç, uzayda sis bastı uşağum!',
    'Gemi sarsılıyor ama çay bardağı dökülmesin, gerisi kolay!',
    'Yanlış şaltere bastın, Rize’ye gidecektik Mars’a saptık!',
    'Zaman azalıyor, düğmelere kemençe çalar gibi bas!',
    'Kaptan Temel bile bu kadar hızlı komut vermemiştir!',
  ],
  kelimelik: [
    'Üç kat kelime karesine oturdun mu rakip susup çayını yudumlar!',
    'Elinde beş tane sessiz harf var, şifre mi çözüyorsun kelime mi?',
    'Çift harf bonusu küçük görünür ama maçın kaderini çevirir!',
    'Sözlüğe sorsak utanacak bir kelime uydurmaya kalkma uşağum!',
    'Aynı anda yedi harf birden koyarsan kahvede efsane olursun!',
  ],
  king: [
    'Rıfkı’yı elinde görenin rengi Karadeniz sisi gibi solar!',
    'Koz seçerken iyi düşün, sonra kız almazda ağlama da!',
    'Kupa papazı yine geldi, masada herkes birbirine yan gözle bakıyor!',
    'Son ikiyi kaptın mı hem puanı hem alkışı toplarsın!',
    'Bu elde el almaz dedik, sen hepsini süpürdün maşallah!',
  ],
  tabu: [
    'Yasaklı kelimeye bir bastın mı düdük öter, bütün mahalle duyar!',
    'Anlat anlat bitiremedin, işaret diline geçme sakın!',
    'Pas hakkı altın değerinde, heyecan yapıp harcama uşağum!',
    'Bu kelimeyi çay demlemeden anlatırsan büyük ustasın!',
    'Süre bitiyor, son saniye golü gibi yapıştır cevabı!',
  ],
  yahtzee: [
    'Beş zar aynı geldi mi masada bayram ilan edilir!',
    'Büyük kent için tek zar bekliyor, dua et düşeş gelmesin!',
    'Kilitlemediğin zar seni üzdü mü? Üzülme, bir sonraki elde dönersin!',
    'Üst tablo bonusunu kaparsan rakip hesap makinesini eline alır!',
    'Zarlar dönüyor, bakalım şans hangi yayladan esecek!',
  ],
  amongus: [
    'Kabin sessiz ama biri çok şüpheli bakıyor, gözünü dört aç!',
    'Görevleri bitirelim derken ışıkları kestiler, kim yaptı bunu?',
    'Acil toplantı zili çaldı, herkes Temel’e bakıyor ama belki masumdur!',
    'Havalandırma kapağından ses geldi, kedi değilse kesin sahtekardır!',
    'Doğru kişiyi oylarsan gemi kurtulur, yanlışsa çaylar uzayda kalır!',
  ],
  yugioh: [
    'Can puanı eriyor ama bir tuzak kartı bütün düelloyu çevirir!',
    'Kartların kalbine güven uşağum, sıradaki çekiş efsane olabilir!',
    'Saldırıya geçmeden önce rakibin kapalı kartına iki kere bak!',
    'Bu canavarın atağı Trabzon fırtınasından bile güçlü!',
    'Savunma moduna geçtin, bakalım rakip barajı aşabilecek mi!',
  ],
  ticaret: [
    'Ucuza al pahalıya sat uşağum, deden de böyle zengin olmuştu!',
    'Arabayı yıkamadan satmaya kalkma, fiyatı düşer benden demesi!',
    'Ev aldın maşallah, şimdi kiracıyla çay içip kira günü bekle!',
    'Piyasa dalgalı, altın düşerken toplarsan seneye villa alırsın!',
    'Fındık sezonu açıldı, depoyu dolduran krallar gibi yaşar!',
  ],
  genel: [
    'Çaylar sıcak, muhabbet koyu, oyun keyfi bol olsun!',
    'Kazanınca gül, kaybedince daha çok gül; maksat neşe!',
    'Bu masada en çok şanslı olan değil, en güzel sohbet eden kazanır!',
    'Kemençe çalınca parmaklar bile masada tempo tutuyor!',
  ],
};

export const KARADENIZ_FIKRALARI: string[] = [
  'Temel bir gün uçağa binmiş. Hostes sormuş: "Temel bey, cam kenarı mı istersiniz, koridor mu?" Temel demiş ki: "Fark etmez, ben zaten ilk durakta ineceğim!"',
  'Temel ile Dursun balık tutmaya gitmiş. Dursun sormuş: "Ula Temel, sence balıkların aklı var mı?" Temel gülmüş: "Olsa oltaya gelirler miydi uşağum!"',
  'Doktor Temel’e sormuş: "Sigara, çay, tuz... Hangisini bırakmak istersin?" Temel ciddi ciddi cevap vermiş: "Doktor bey, ben en iyisi seni bırakayım!"',
  'Fadime Temel’e kızmış: "Temel, doğum günümü yine unuttun!" Temel şaşırmış: "Ne unutması Fadime, ben senin hiç yaşlanmadığını sanıyordum!"',
  'Temel yeni bir saat almış. Dursun bakmış: "Ula bu saat geri kalıyor!" Temel gülümsemiş: "Olsun uşağum, bana vakit lazım!"',
  'Dursun Temel’e sormuş: "Neden şemsiyeyi açık taşıyorsun, hava güneşli!" Temel demiş: "Ya aniden yağmur yağarsa? Hazırlıksız yakalanmam!"',
  'Temel restoranda garsona seslenmiş: "Garson bey, çorbamda sinek var!" Garson bakmış: "Efendim o sinek değil, nane." Temel kaşığa bakıp demiş: "İyi o zaman, ama nane biraz yüzüyor gibi!"',
  'İdris Temel’e demiş: "Ula telefonun çalıyor, açsana!" Temel rahat rahat demiş: "Açmayacağım, çünkü önemli bir şey olsa mesaj atardı, hem ben zaten buradayım!"',
  'Temel’e sormuşlar: "Dünyanın en hızlı şeyi nedir?" Temel hiç düşünmeden cevaplamış: "Fadime’nin elimde sıcak çayla halıya bastığımı görmesi!"',
  'Temel köyde çatıya çıkmış. Dursun aşağıdan bağırmış: "Temel, düşersin dikkat et!" Temel aşağı bakıp: "Merak etme Dursun, düştüğümde hemen kalkmasını bilirim!"',
  'Temel ile Dursun sinemaya gitmiş. Film bitince Dursun sormuş: "Nasıl buldun?" Temel demiş: "Çok güzeldi ama bir daha bilet alırken ekranı gören yerden alalım!"',
  'Fadime Temel’e sormuş: "Beni ne kadar seviyorsun?" Temel düşünmüş: "Rize’nin çayı kadar, Trabzon’un yağmuru kadar... Yani her gün mutlaka lazımsın!"',
];

export function pickNextJoke(key: GameJokeKey, lastText?: string): string {
  const pool = GAME_JOKES[key]?.length ? GAME_JOKES[key] : GAME_JOKES.genel;
  if (pool.length === 1) return pool[0];
  let candidate = pool[Math.floor(Math.random() * pool.length)];
  for (let i = 0; i < 6 && candidate === lastText; i++) {
    candidate = pool[Math.floor(Math.random() * pool.length)];
  }
  return candidate;
}

export function pickNextFikra(lastText?: string): string {
  if (KARADENIZ_FIKRALARI.length === 1) return KARADENIZ_FIKRALARI[0];
  let candidate =
    KARADENIZ_FIKRALARI[Math.floor(Math.random() * KARADENIZ_FIKRALARI.length)];
  for (let i = 0; i < 6 && candidate === lastText; i++) {
    candidate =
      KARADENIZ_FIKRALARI[Math.floor(Math.random() * KARADENIZ_FIKRALARI.length)];
  }
  return candidate;
}
