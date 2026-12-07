import type { SeoArticle } from "./types";

const D = "2026-12-07";

/**
 * İşletmelere yönelik çözüm sayfaları: "randevu sistemi", "randevu programı" ve sektör varyantları.
 * Fiyat rakamı yazılmaz (değişir); /fiyatlar sayfasına bağlanır. Özellikler ürünle birebir aynı olmalı.
 */
export const COZUMLER: SeoArticle[] = [
  {
    path: "/randevu-sistemi",
    kind: "cozum",
    audience: "isletme",
    short: "Online randevu sistemi",
    metaTitle: "Online Randevu Sistemi – 30 Gün Ücretsiz Deneyin",
    metaDescription: "İşletmeniz için online randevu sistemi: 7/24 randevu sayfası, çakışmasız çalışan takvimi, otomatik SMS hatırlatma, müşteri takibi ve kasa tek panelde. Kart gerekmez, 30 gün ücretsiz.",
    keywords: ["randevu sistemi", "online randevu sistemi", "randevu alma sistemi", "işletme randevu sistemi", "randevu yönetim sistemi", "randevu takip sistemi"],
    eyebrow: "İşletmeler için",
    h1: "Online randevu sistemi: müşteriniz 7/24 randevu alsın, siz işinize bakın",
    lead: "SeninRandevun; kuaför, berber, güzellik merkezi, klinik, stüdyo ve danışmanlık gibi randevuyla çalışan işletmeler için hazırlanmış bir online randevu sistemidir. Müşterileriniz size özel randevu sayfanızdan uygun saati kendisi seçer, sistem çakışmayı engeller, hatırlatma mesajını gönderir; siz de tüm günü tek ekrandan yönetirsiniz.",
    answer: "Online randevu sistemi, müşterilerin işletmenin boş saatlerini internetten görüp telefon açmadan randevu oluşturmasını sağlayan yazılımdır. İyi bir sistem; çalışan bazlı takvim, çakışma kontrolü, otomatik SMS hatırlatma, iptal/değişiklik bağlantısı ve müşteri geçmişini bir arada sunar.",
    blocks: [
      {
        h: "Online randevu sistemi ne işe yarar?",
        p: [
          "Telefonla ya da mesajla randevu vermek, gün içinde en çok zaman kaybettiren işlerden biridir: müşteri ararken elinizde makas, fırça ya da başka bir müşteri vardır; mesajlar geç cevaplanır, saatler deftere yanlış yazılır, aynı saate iki kişi verilir.",
          "Online randevu sistemi bu trafiği müşteriye devreder. Müşteri hangi hizmeti, hangi çalışandan, hangi gün ve saatte istediğini kendisi seçer; sistem yalnızca gerçekten boş olan saatleri gösterir. Randevu oluştuğu anda takviminize düşer, size bildirim gelir, müşteriye onay ve hatırlatma mesajı gider.",
        ],
      },
      {
        h: "SeninRandevun randevu sisteminde neler var?",
        list: [
          "Size özel online randevu sayfası ve QR kod: Instagram profilinize, Google işletme profilinize ve WhatsApp mesajlarınıza koyabileceğiniz tek bir bağlantı.",
          "Çalışan bazlı, çakışmasız takvim: her çalışanın kendi çalışma saatleri, molaları, izin günleri ve verdiği hizmetler ayrı tanımlanır.",
          "Aynı anda birden fazla randevu kapasitesi: koltuk, oda ya da cihaz sayınıza göre bir çalışana aynı saatte kaç randevu verilebileceğini siz belirlersiniz.",
          "Otomatik SMS ve uygulama bildirimi: randevu onayı, hatırlatma ve iptal mesajları kendiliğinden gider.",
          "Müşterinin kendi randevusunu iptal etmesi ya da saatini değiştirmesi için güvenli bağlantı; boşalan saat hemen yeniden satışa açılır.",
          "Ek hizmet seçimi ve süre hesabı: müşteri ana hizmetin yanına ek hizmet eklediğinde randevu süresi otomatik uzar.",
          "Grup randevusu: müşteri kendisiyle birlikte 2–3 kişiye aynı saate randevu alabilir; sistem arkadaşlarını boş çalışanlara dağıtır.",
          "Bekleme listesi: dolu günler için müşteri sıraya girer, yer açılınca haberdar edilir.",
          "Müşteri kartı (CRM): ziyaret geçmişi, notlar, harcama ve gelmeme kayıtları tek profilde.",
          "Kasa, adisyon, paket/seans takibi, stok ve raporlar; birden fazla şube için tek hesap.",
        ],
      },
      {
        h: "Randevu sistemine geçmek ne kadar sürer?",
        steps: [
          "Ücretsiz hesap açın: kredi kartı gerekmez, birkaç dakika sürer.",
          "Hizmetlerinizi, sürelerini ve fiyatlarını ekleyin; çalışanlarınızı ve çalışma saatlerinizi tanımlayın. Kurulum rehberi sizi adım adım götürür.",
          "Randevu bağlantınızı Instagram biyografinize, Google işletme profilinize ve WhatsApp durumunuza koyun. Aynı gün ilk online randevunuzu alabilirsiniz.",
        ],
      },
      {
        h: "Randevu sistemi seçerken nelere bakmalısınız?",
        list: [
          "Müşteri uygulama indirmek zorunda mı? SeninRandevun'da müşteri tarayıcıdan, üye olmadan randevu alabilir; isterse mobil uygulamayı kullanır.",
          "Çakışma kontrolü sunucu tarafında mı yapılıyor? Aynı saniyede gelen iki talep aynı boş saati kapmamalı. Bizde randevular gün bazlı kilitle yazılır.",
          "Hatırlatma otomatik mi? Gelmeyen müşteri oranını en çok düşüren şey zamanında giden hatırlatmadır.",
          "Çalışan, şube ve SMS limitleri işinize uyuyor mu? Paketleri fiyatlar sayfasında açıkça karşılaştırabilirsiniz.",
          "Veriler kimde? Müşteri listeniz sizindir; KVKK'ya uygun saklanır, randevu kayıtlarınızı istediğiniz zaman CSV olarak indirebilirsiniz.",
        ],
      },
      {
        h: "Hangi işletmeler kullanabilir?",
        p: [
          "Randevuyla çalışan her işletme: kuaför, berber, güzellik merkezi, nail studio, kirpik ve kaş stüdyosu, spa ve masaj salonu, pilates ve PT stüdyosu, diyetisyen, psikolog, fizyoterapist, veteriner, dövme stüdyosu, fotoğrafçı, eğitim ve danışmanlık ofisleri. Sektörünüze özel sayfalarda daha ayrıntılı örnekler bulabilirsiniz.",
        ],
      },
    ],
    faq: [
      { question: "Online randevu sistemi ücretli mi?", answer: "SeninRandevun'u 30 gün boyunca kredi kartı vermeden, tüm özellikleri açık şekilde ücretsiz deneyebilirsiniz. Deneme bitince işletmenize uyan paketi seçersiniz; siz onaylamadan ücretli dönem başlamaz. Güncel paketler fiyatlar sayfasındadır." },
      { question: "Müşterilerim randevu almak için uygulama indirmeli mi?", answer: "Hayır. Müşteri size özel randevu bağlantısını açıp tarayıcıdan randevu alabilir. Uygulama isteyen müşteriler için mobil uygulama da vardır." },
      { question: "Aynı saate iki randevu düşer mi?", answer: "Hayır. Sistem her çalışanın kapasitesine göre yalnız boş saatleri gösterir ve randevuyu yazarken çakışmayı yeniden kontrol eder. Birden fazla koltuğunuz ya da odanız varsa aynı anda kaç randevu alınacağını siz belirlersiniz." },
      { question: "Hatırlatma mesajları otomatik mi gidiyor?", answer: "Evet. Randevu onayı ve hatırlatma SMS'i ile uygulama bildirimi otomatik gönderilir. Paketinizde aylık SMS hakkı bulunur." },
      { question: "Telefonla gelen randevuları da sisteme girebilir miyim?", answer: "Evet. Panelden ya da işletme uygulamasından elle randevu ekleyebilirsiniz; online ve telefonla gelen randevular aynı takvimde görünür, çakışmaz." },
    ],
    related: ["/randevu-programi", "/ucretsiz-randevu-sistemi", "/kuafor-randevu-programi", "/berber-randevu-programi", "/sms-randevu-hatirlatma", "/randevu-linki", "/rehber/randevuya-gelmeyen-musteri"],
    published: D,
    updated: D,
  },
  {
    path: "/randevu-programi",
    kind: "cozum",
    audience: "isletme",
    short: "Randevu programı",
    metaTitle: "Randevu Programı – Bilgisayar ve Telefondan Randevu Takibi",
    metaDescription: "Randevu programı arıyorsanız: kurulum gerektirmeyen, bilgisayar, tablet ve telefondan çalışan, müşteri takibi ve SMS hatırlatmalı randevu takip programı. 30 gün ücretsiz.",
    keywords: ["randevu programı", "randevu takip programı", "ücretsiz randevu programı", "randevu defteri programı", "randevu yazılımı", "müşteri randevu programı"],
    eyebrow: "Randevu takip programı",
    h1: "Randevu programı: defter, ajanda ve Excel yerine tek takvim",
    lead: "SeninRandevun, bilgisayara kurulum gerektirmeyen bulut tabanlı bir randevu takip programıdır. Bilgisayardan, tabletten ve telefondan aynı takvime ulaşırsınız; online gelen ve telefonla verilen randevular tek yerde toplanır.",
    answer: "Randevu programı, işletmenin randevularını, çalışan takvimlerini ve müşteri bilgilerini dijital olarak tutan yazılımdır. Bulut tabanlı programlar kurulum gerektirmez, her cihazdan çalışır ve müşteriye online randevu alma imkânı da verir.",
    blocks: [
      {
        h: "Randevu defterinden programa neden geçmeli?",
        list: [
          "Defter tek yerdedir; program cebinizdedir. Dükkânda olmasanız da günün planını görürsünüz.",
          "Defterde silinti, okunmayan yazı ve çift kayıt olur; program boş olmayan saate randevu yazdırmaz.",
          "Defter hatırlatma göndermez; program randevudan önce müşteriye otomatik SMS atar.",
          "Defterde müşteri geçmişi kaybolur; programda her müşterinin ne zaman geldiği, hangi hizmeti aldığı ve notları saklanır.",
          "Ay sonunda kimin ne kadar iş yaptığını, hangi hizmetin çok satıldığını programdaki raporlardan görürsünüz.",
        ],
      },
      {
        h: "SeninRandevun randevu programının özellikleri",
        list: [
          "Günlük, haftalık ve çalışan bazlı takvim görünümü",
          "Sürükle-bırak ile saat değiştirme, hızlı randevu ekleme",
          "Müşteri kartı: telefon, notlar, geçmiş randevular, gelmeme kaydı",
          "Hizmet süresi ve fiyatı, çalışana özel fiyat ve süre",
          "Online randevu sayfası ve QR kod",
          "Otomatik SMS hatırlatma ve uygulama bildirimi",
          "Kasa, adisyon, paket/seans ve stok takibi",
          "Çoklu şube ve yetkili çalışan hesapları",
          "Doluluk, gelir ve çalışan performans raporları",
        ],
      },
      {
        h: "Kurulum var mı, hangi cihazlarda çalışır?",
        p: [
          "Kurulum yoktur. Program tarayıcıda çalışır; Windows, Mac, tablet ve telefonda aynı hesapla açabilirsiniz. Veriler güvenli bulut altyapısında saklanır, bilgisayarınız bozulsa da kaybolmaz.",
          "Çalışanlarınıza kendi hesaplarını açabilir, yalnızca kendi takvimlerini görmelerini sağlayabilirsiniz.",
        ],
      },
      {
        h: "Eski randevularımı ve müşteri listemi taşıyabilir miyim?",
        p: [
          "Evet. Müşterilerinizi panelden ekleyebilir, gelecek randevularınızı takvime girebilirsiniz; müşteri ilk randevusunu aldığında kartı kendiliğinden oluşur. Geçişi kolaylaştırmak için randevu defterinden online sisteme geçiş rehberimize göz atın.",
        ],
      },
    ],
    faq: [
      { question: "Ücretsiz randevu programı var mı?", answer: "SeninRandevun'u 30 gün boyunca ücretsiz ve tüm özellikleri açık kullanabilirsiniz; kredi kartı istenmez. Sonrasında işletmenizin büyüklüğüne uygun paketi seçersiniz." },
      { question: "Randevu programı internetsiz çalışır mı?", answer: "Program bulut tabanlıdır; randevuların anlık ve çakışmasız tutulması için internet bağlantısı gerekir. Telefonunuzun mobil verisi yeterlidir." },
      { question: "Birden fazla çalışanın takvimini ayrı tutabilir miyim?", answer: "Evet. Her çalışanın çalışma saatleri, izinleri, verdiği hizmetler ve randevuları ayrı tutulur; isterseniz tüm ekibi tek ekranda yan yana görürsünüz." },
      { question: "Program müşterilere mesaj atıyor mu?", answer: "Evet. Randevu onayı ve hatırlatma mesajları otomatik gider; iptal ve saat değişikliğinde de müşteri bilgilendirilir." },
    ],
    related: ["/randevu-sistemi", "/ucretsiz-randevu-sistemi", "/randevu-uygulamasi", "/rehber/randevu-defterinden-online-sisteme-gecis", "/kuafor-randevu-programi"],
    published: D,
    updated: D,
  },
  {
    path: "/kuafor-randevu-programi",
    kind: "cozum",
    audience: "isletme",
    short: "Kuaför randevu programı",
    metaTitle: "Kuaför Randevu Programı – Online Randevu ve Salon Yönetimi",
    metaDescription: "Kuaförler için randevu programı: saç kesimi, boya, fön gibi farklı süreli hizmetler, çalışan bazlı takvim, ek hizmet, otomatik SMS hatırlatma ve kasa. 30 gün ücretsiz deneyin.",
    keywords: ["kuaför randevu programı", "kuaför randevu sistemi", "kuaför programı", "salon randevu programı", "bayan kuaför randevu sistemi", "kuaför yönetim programı"],
    eyebrow: "Kuaför salonları için",
    h1: "Kuaför randevu programı: boya ile fönü aynı takvimde karıştırmadan yönetin",
    lead: "Kuaförde her hizmetin süresi farklıdır: kesim yarım saat, boya iki saat, röfle üç saat sürebilir. SeninRandevun hizmet sürelerini ve ek hizmetleri hesaba katarak yalnızca gerçekten uygun olan saatleri müşteriye gösterir.",
    answer: "Kuaför randevu programı; hizmet sürelerini, çalışanların uzmanlıklarını ve salon kapasitesini hesaba katarak müşterinin online randevu almasını ve salonun günü tek takvimden yönetmesini sağlayan yazılımdır.",
    blocks: [
      {
        h: "Kuaförlere özel ne sunuyoruz?",
        list: [
          "Farklı süreli hizmetler: kesim, fön, boya, röfle, keratin, gelin başı… her biri kendi süresiyle.",
          "Ek hizmet: müşteri kesimin yanına fön ya da bakım eklediğinde randevu süresi otomatik uzar.",
          "Çalışana özel fiyat ve süre: usta ile kalfa aynı hizmeti farklı fiyata yapabilir.",
          "Kapasite: bir çalışana aynı anda birden fazla müşteri (boya beklerken fön gibi) verebilirsiniz.",
          "Arkadaşıyla birlikte randevu: müşteri kendisiyle birlikte 2–3 kişiye aynı saate randevu alır.",
          "Paket ve seans: keratin ya da bakım paketlerini seans seans düşün.",
          "Gelmeyen müşteri kaydı ve otomatik hatırlatma ile boş koltuk azalır.",
        ],
      },
      {
        h: "Müşteri tarafında nasıl görünüyor?",
        steps: [
          "Müşteri Instagram biyografinizdeki bağlantıya ya da salonunuzdaki QR koda dokunur.",
          "Hizmeti ve isterse çalışanı seçer, takvimde yalnız boş saatleri görür.",
          "Adını ve telefonunu yazıp randevuyu onaylar; onay mesajı ve hatırlatma otomatik gider.",
        ],
      },
      {
        h: "Salon yönetimi tek yerde",
        p: [
          "Randevu bittiğinde adisyonu kapatın, kullanılan ürünü stoktan düşün, günün kasasını görün. Ay sonunda hangi çalışanın ne kadar ciro yaptığını ve hangi hizmetin öne çıktığını raporlardan izleyin.",
          "Salonunuz SeninRandevun'un müşteri tarafındaki keşfet sayfasında da listelenir; yakınında kuaför arayan yeni müşteriler sizi bulabilir.",
        ],
      },
    ],
    faq: [
      { question: "Boya gibi uzun işlemlerde arada başka müşteri alabilir miyim?", answer: "Evet. Çalışan için 'aynı anda kaç randevu' kapasitesini 2 ya da daha fazla yaparak boya beklerken başka bir müşteriye hizmet verebilirsiniz." },
      { question: "Müşteri hangi kuaförden almak istediğini seçebilir mi?", answer: "Evet. Müşteri isterse belirli bir çalışanı seçer, istemezse sistem uygun olan çalışanı kendisi atar." },
      { question: "Kuaför randevu programının fiyatı ne kadar?", answer: "İlk 30 gün ücretsizdir ve kredi kartı gerekmez. Güncel paket fiyatları ile çalışan ve SMS limitleri fiyatlar sayfasında yer alır." },
    ],
    related: ["/randevu-sistemi", "/berber-randevu-programi", "/guzellik-merkezi-randevu-programi", "/kuafor-randevu", "/rehber/instagram-randevu-linki-ekleme"],
    published: D,
    updated: D,
  },
  {
    path: "/berber-randevu-programi",
    kind: "cozum",
    audience: "isletme",
    short: "Berber randevu programı",
    metaTitle: "Berber Randevu Programı – Sıra Beklemeden Online Randevu",
    metaDescription: "Berberler için randevu sistemi: müşteri sıra beklemeden online randevu alsın, canlı sıra ekranı, usta bazlı takvim, otomatik SMS hatırlatma ve kasa. 30 gün ücretsiz.",
    keywords: ["berber randevu programı", "berber randevu sistemi", "erkek kuaförü randevu sistemi", "berber programı", "berber randevu uygulaması", "berber sıra sistemi"],
    eyebrow: "Berber ve erkek kuaförleri için",
    h1: "Berber randevu programı: dükkânda sıra değil, takvimde randevu",
    lead: "Cumartesi öğleden sonra dükkânın dolup taşması, sıra bekleyip giden müşteriler, telefonun susmaması… SeninRandevun ile müşterileriniz ustayı ve saati online seçer; randevusuz gelenler için de canlı sıra ekranı vardır.",
    answer: "Berber randevu programı, müşterinin ustayı ve saati telefonundan seçip sıra beklemeden randevu almasını; berberin de randevuları, randevusuz sırayı ve kasayı tek ekrandan yönetmesini sağlar.",
    blocks: [
      {
        h: "Berberlere özel özellikler",
        list: [
          "Usta bazlı takvim: her ustanın kendi saatleri, molası ve izin günleri.",
          "Kısa hizmetlerde hızlı akış: saç, sakal, saç+sakal, çocuk tıraşı gibi hizmetler kendi süreleriyle.",
          "Canlı sıra: randevusuz gelen müşteriler sıraya girer, sırasını telefonundan takip eder.",
          "Arkadaşıyla ya da çocuğuyla birlikte randevu: 2–3 kişi aynı saate, boş ustalara dağıtılarak.",
          "Otomatik SMS hatırlatma ile gelmeyen müşteri azalır.",
          "Adisyon, kasa ve günlük ciro takibi.",
        ],
      },
      {
        h: "Randevu bağlantınızı nereye koymalısınız?",
        p: [
          "Instagram biyografinize, Google işletme profilinizdeki 'Randevu' alanına, WhatsApp durumunuza ve dükkân camınıza QR kod olarak. Müşteri bir kez randevu aldıktan sonra bir dahakine aynı bağlantıdan saniyeler içinde yeniden alır.",
        ],
      },
    ],
    faq: [
      { question: "Randevusuz gelen müşterileri ne yapacağım?", answer: "Canlı sıra özelliğiyle randevusuz müşterileri sıraya alabilir, randevulu müşterilerle çakışmadan hizmet verebilirsiniz." },
      { question: "Müşteri belirli bir ustayı seçebilir mi?", answer: "Evet. Müşteri ustayı seçebilir ya da 'fark etmez' diyerek ilk boş ustaya randevu alabilir." },
      { question: "Berber randevu sistemi pahalı mı?", answer: "İlk 30 gün ücretsizdir, kredi kartı istenmez. Sonrasında usta sayınıza göre paket seçersiniz; fiyatlar sayfasında güncel bilgiler var." },
    ],
    related: ["/randevu-sistemi", "/kuafor-randevu-programi", "/berber-randevu", "/sms-randevu-hatirlatma", "/rehber/arkadasla-birlikte-randevu"],
    published: D,
    updated: D,
  },
  {
    path: "/guzellik-merkezi-randevu-programi",
    kind: "cozum",
    audience: "isletme",
    short: "Güzellik merkezi programı",
    metaTitle: "Güzellik Merkezi Randevu Programı – Seans, Paket ve Kabin Takibi",
    metaDescription: "Güzellik merkezi randevu programı: lazer, cilt bakımı, kirpik, kaş ve nail hizmetlerinde seans/paket takibi, kabin kapasitesi, online randevu ve otomatik SMS hatırlatma. 30 gün ücretsiz.",
    keywords: ["güzellik merkezi randevu programı", "güzellik salonu programı", "güzellik merkezi yönetim programı", "seans takip programı", "lazer epilasyon randevu sistemi", "estetik randevu programı"],
    eyebrow: "Güzellik merkezleri için",
    h1: "Güzellik merkezi randevu programı: seanslar, paketler ve kabinler tek takvimde",
    lead: "Güzellik merkezlerinde randevu, seans ve paketle iç içedir. Müşteri 8 seanslık paketin kaçıncı seansında? Hangi kabin hangi saatte boş? SeninRandevun bu soruları tek ekranda cevaplar.",
    blocks: [
      {
        h: "Güzellik merkezlerine özel",
        list: [
          "Paket ve seans takibi: satılan paketten her randevuda seans düşer, kalan seans görünür.",
          "Kabin/cihaz kapasitesi: aynı anda kaç randevu alınabileceğini çalışana ya da kaynağa göre belirleyin.",
          "Farklı süreli hizmetler ve ek hizmetler.",
          "Müşteri notları: cilt tipi, alerji, önceki işlemler.",
          "Kampanya ve otomatik mesajlar: seans hatırlatma, uzun süredir gelmeyen müşteriye mesaj.",
          "Kasa, taksitli paket tahsilatı ve stok.",
        ],
      },
      {
        h: "Müşteriniz neden online randevuyu sever?",
        p: [
          "Güzellik merkezi müşterileri çoğunlukla iş çıkışı ya da gece randevu planlar. Online randevu sayfanız mesai dışında da açık olduğu için bu talepler kaybolmaz; sabah geldiğinizde takviminiz dolmuş olur.",
        ],
      },
    ],
    faq: [
      { question: "Paket satışında kalan seansları görebilir miyim?", answer: "Evet. Paket ve seans takibi ile her müşterinin satın aldığı paketi, kullandığı ve kalan seansları görürsünüz." },
      { question: "Lazer cihazım tek; aynı saate iki randevu düşer mi?", answer: "Hayır. Kapasiteyi 1 yaptığınızda o kaynakta aynı saate ikinci randevu verilmez." },
    ],
    related: ["/randevu-sistemi", "/kuafor-randevu-programi", "/pilates-randevu-sistemi", "/guzellik-merkezi-randevu", "/sms-randevu-hatirlatma"],
    published: D,
    updated: D,
  },
  {
    path: "/pilates-randevu-sistemi",
    kind: "cozum",
    audience: "isletme",
    short: "Pilates ve stüdyo randevu sistemi",
    metaTitle: "Pilates Randevu Sistemi – Grup Ders, Seans ve Paket Takibi",
    metaDescription: "Pilates, reformer, yoga ve PT stüdyoları için randevu sistemi: ders kapasitesi, seans paketleri, eğitmen takvimi, online rezervasyon ve otomatik hatırlatma. 30 gün ücretsiz deneyin.",
    keywords: ["pilates randevu sistemi", "reformer pilates randevu programı", "stüdyo randevu sistemi", "pt randevu programı", "yoga stüdyosu randevu", "spor salonu randevu sistemi"],
    eyebrow: "Pilates, yoga ve PT stüdyoları için",
    h1: "Pilates randevu sistemi: reformer sayınız kadar kapasite, paket kadar seans",
    lead: "Stüdyonuzda 4 reformer varsa bir saate 4 kişi alırsınız; beşinci kişi bekleme listesine girer. SeninRandevun kapasiteyi, eğitmen takvimini ve paket seanslarını otomatik takip eder.",
    blocks: [
      {
        h: "Stüdyolar için",
        list: [
          "Eğitmen başına kapasite: aynı saatte kaç kişinin ders alabileceğini belirleyin.",
          "Seans paketleri: 8'li, 12'li paketlerde her derste seans düşer.",
          "Bekleme listesi: dolu derse yazılmak isteyen müşteri sıraya girer.",
          "Arkadaşıyla birlikte rezervasyon: müşteri 2–3 kişilik grup olarak aynı saate yer ayırır.",
          "Otomatik hatırlatma ve iptal bağlantısı: son dakika iptallerinde yer hemen açılır.",
        ],
      },
    ],
    faq: [
      { question: "Grup dersleri için kontenjan belirleyebilir miyim?", answer: "Evet. Her eğitmen için aynı anda alınabilecek randevu sayısını belirleyerek ders kontenjanını yönetirsiniz." },
      { question: "Paket bitince uyarı alır mıyım?", answer: "Paket ve seans takibinde kalan seans sayısı görünür; paket biten müşterileri kolayca listeleyebilirsiniz." },
    ],
    related: ["/randevu-sistemi", "/spor-randevu", "/guzellik-merkezi-randevu-programi", "/rehber/arkadasla-birlikte-randevu"],
    published: D,
    updated: D,
  },
  {
    path: "/ucretsiz-randevu-sistemi",
    kind: "cozum",
    audience: "isletme",
    short: "Ücretsiz randevu sistemi",
    metaTitle: "Ücretsiz Randevu Sistemi – 30 Gün Kartsız, Tüm Özellikler Açık",
    metaDescription: "Ücretsiz randevu sistemi arayan işletmeler için: SeninRandevun'u 30 gün boyunca kredi kartı vermeden, tüm özellikler açık deneyin. Online randevu sayfası, takvim, SMS hatırlatma, müşteri takibi.",
    keywords: ["ücretsiz randevu sistemi", "ücretsiz online randevu sistemi", "bedava randevu programı", "ücretsiz randevu programı", "ücretsiz randevu uygulaması işletme"],
    eyebrow: "Kart gerekmez",
    h1: "Ücretsiz randevu sistemi: 30 gün boyunca her şey açık, kart yok",
    lead: "Bir randevu sistemini işletmenizde gerçekten denemeden karar vermek zordur. Bu yüzden SeninRandevun'u 30 gün boyunca kredi kartı istemeden, en kapsamlı paketteki tüm özelliklerle ücretsiz kullanabilirsiniz.",
    answer: "SeninRandevun işletmelere 30 günlük ücretsiz deneme sunar: kredi kartı istenmez, tüm özellikler açıktır ve siz onaylamadan ücretli döneme geçilmez.",
    blocks: [
      {
        h: "Ücretsiz denemede neler açık?",
        list: [
          "Online randevu sayfası, QR kod ve keşfet sayfasında listelenme",
          "Çalışan bazlı takvim, kapasite, ek hizmet ve grup randevusu",
          "SMS ve uygulama bildirimleri",
          "Müşteri kartı, yorumlar ve bekleme listesi",
          "Kasa, adisyon, paket/seans, stok ve raporlar",
          "Çoklu şube, canlı sıra ve otomasyonlar",
        ],
      },
      {
        h: "\"Tamamen bedava\" sistemlerde nelere dikkat etmeli?",
        list: [
          "SMS gönderimi gerçek bir maliyettir; tamamen ücretsiz sistemlerde hatırlatma ya hiç yoktur ya da ayrıca ücretlendirilir.",
          "Reklam gösteren ya da müşterilerinizi başka işletmelere yönlendiren sistemler olabilir.",
          "Destek, veri dışa aktarma ve çalışan sayısı çoğunlukla sınırlıdır.",
          "Müşteri verilerinizin kimde ve nasıl saklandığına (KVKK) mutlaka bakın.",
        ],
      },
      {
        h: "Deneme bitince ne olur?",
        p: [
          "Deneme süresi bitmeden size hatırlatırız. İşletmenize uyan paketi seçerseniz kesintisiz devam edersiniz; seçmezseniz hesabınız ücretlendirilmez. Siz onaylamadan ücretli dönem başlamaz.",
        ],
      },
    ],
    faq: [
      { question: "Ücretsiz deneme için kredi kartı gerekiyor mu?", answer: "Hayır. Yalnız işletme bilgilerinizle hesap açarsınız." },
      { question: "Deneme sırasında aldığım randevular silinir mi?", answer: "Hayır. Paket seçtiğinizde tüm randevularınız, müşterileriniz ve ayarlarınız olduğu gibi kalır." },
      { question: "Denemede SMS gönderebilir miyim?", answer: "Evet. Deneme sürecinde SMS ve uygulama bildirimleri de çalışır." },
    ],
    related: ["/randevu-sistemi", "/randevu-programi", "/fiyatlar", "/rehber/randevu-defterinden-online-sisteme-gecis"],
    published: D,
    updated: D,
  },
  {
    path: "/randevu-uygulamasi",
    kind: "cozum",
    audience: "isletme",
    short: "Randevu uygulaması",
    metaTitle: "Randevu Uygulaması – İşletme ve Müşteri İçin Mobil Randevu",
    metaDescription: "Randevu uygulaması: müşteriler yakınındaki işletmeden saniyeler içinde randevu alır; işletmeler takvimi, bildirimleri ve müşterileri telefondan yönetir. iPhone ve web'de.",
    keywords: ["randevu uygulaması", "randevu alma uygulaması", "işletme randevu uygulaması", "kuaför randevu uygulaması", "berber randevu uygulaması", "mobil randevu"],
    eyebrow: "Mobil uygulama",
    h1: "Randevu uygulaması: randevu almak da vermek de telefonunuzda",
    lead: "SeninRandevun hem müşteriler hem işletmeler için tek uygulamadır. Müşteriler yakınlarındaki kuaför, berber, güzellik merkezi ve diğer işletmeleri keşfedip randevu alır; işletmeler takvimlerini cebinden yönetir.",
    blocks: [
      {
        h: "Müşteriler için",
        list: [
          "Yakınındaki işletmeleri harita ve kategoriyle keşfet",
          "Gerçek boş saatleri gör, saniyeler içinde randevu al",
          "Arkadaşınla birlikte aynı saate randevu al",
          "Randevu hatırlatma bildirimi, tek dokunuşla iptal ya da saat değiştirme",
          "Geçmiş randevular ve favori işletmeler",
        ],
      },
      {
        h: "İşletmeler için",
        list: [
          "Yeni randevu, iptal ve değişiklikte anlık bildirim",
          "Günlük takvim, hızlı randevu ekleme ve müşteri kartı",
          "Telefonla gelen randevuyu saniyeler içinde girme",
          "Gün sonu kasa ve doluluk özeti",
        ],
      },
      {
        h: "Uygulama şart mı?",
        p: [
          "Hayır. Müşterileriniz uygulama indirmeden tarayıcıdan da randevu alabilir; bu sayede randevu bağlantınızı paylaştığınız herkes hemen randevu oluşturabilir. Uygulama, sık gelen müşteriler ve işletme sahipleri için ek kolaylıktır.",
        ],
      },
    ],
    faq: [
      { question: "Randevu uygulaması ücretsiz mi?", answer: "Müşteriler için uygulama ve randevu almak tamamen ücretsizdir. İşletmeler 30 gün ücretsiz dener, sonra paket seçer." },
      { question: "Uygulamayı nereden indirebilirim?", answer: "Mobil uygulama sayfamızdan güncel mağaza bağlantılarına ulaşabilirsiniz. Uygulama yoksa da web sitesinden aynı şekilde randevu alınır." },
    ],
    related: ["/mobil-uygulama", "/randevu-sistemi", "/online-randevu", "/kesfet"],
    published: D,
    updated: D,
  },
  {
    path: "/sms-randevu-hatirlatma",
    kind: "cozum",
    audience: "isletme",
    short: "SMS randevu hatırlatma",
    metaTitle: "SMS Randevu Hatırlatma – Otomatik Mesajla Gelmeyen Müşteriyi Azaltın",
    metaDescription: "Otomatik SMS randevu hatırlatma: randevu onayı, randevudan önce hatırlatma, iptal ve saat değişikliği mesajları kendiliğinden gider. Gelmeyen müşteri ve boş koltuk azalır.",
    keywords: ["sms randevu hatırlatma", "randevu hatırlatma sms", "otomatik randevu hatırlatma", "randevu hatırlatma sistemi", "randevu sms programı"],
    eyebrow: "Otomatik hatırlatma",
    h1: "SMS randevu hatırlatma: müşterinizi tek tek aramayı bırakın",
    lead: "Randevuya gelmeyen her müşteri, boş kalan bir saat ve kaybedilen bir gelirdir. Çoğu zaman sebep kötü niyet değil, unutmaktır. SeninRandevun randevudan önce müşterinize otomatik hatırlatma gönderir.",
    answer: "Otomatik SMS randevu hatırlatma, randevu sisteminin randevudan belirli bir süre önce müşteriye kendiliğinden mesaj göndermesidir. Müşteri mesajdaki bağlantıdan gerekirse iptal ya da saat değişikliği yapar; boşalan saat başka müşteriye açılır.",
    blocks: [
      {
        h: "Hangi mesajlar otomatik gider?",
        list: [
          "Randevu onayı: tarih, saat, hizmet ve işletme adresiyle",
          "Randevu hatırlatması: randevudan önce",
          "İptal ve saat değişikliği bildirimi",
          "Uygulama kullanan müşterilere ayrıca anlık bildirim",
        ],
      },
      {
        h: "Hatırlatma neden işe yarar?",
        p: [
          "Hatırlatma alan müşteri ya gelir ya da gelemeyeceğini önceden bildirir. İkisi de işletme için iyidir: gelen müşteri ciro demektir, önceden iptal eden müşterinin saati ise başka birine satılabilir. Mesajdaki iptal/değiştir bağlantısı, müşterinin sizi aramadan bunu yapmasını sağlar.",
          "Gelmeme kayıtları müşteri kartında tutulur; sık gelmeyen müşterileri görebilir, onlar için farklı kurallar uygulayabilirsiniz.",
        ],
      },
    ],
    faq: [
      { question: "SMS için ayrı ücret ödüyor muyum?", answer: "Her pakette aylık SMS hakkı bulunur; miktarlar fiyatlar sayfasında yazar. Uygulama bildirimleri SMS hakkından düşmez." },
      { question: "Mesaj metnini değiştirebilir miyim?", answer: "Mesajlar işletme adınız, randevu bilgileri ve iptal/değiştir bağlantısıyla otomatik hazırlanır; otomasyonlar bölümünden ek mesaj kuralları oluşturabilirsiniz." },
    ],
    related: ["/randevu-sistemi", "/rehber/randevuya-gelmeyen-musteri", "/randevu-programi", "/fiyatlar"],
    published: D,
    updated: D,
  },
  {
    path: "/randevu-linki",
    kind: "cozum",
    audience: "isletme",
    short: "Randevu linki ve QR kod",
    metaTitle: "Randevu Linki Oluştur – Instagram, Google ve WhatsApp İçin",
    metaDescription: "İşletmenize özel randevu linki ve QR kod oluşturun; Instagram biyografinize, Google işletme profilinize ve WhatsApp'a ekleyin. Müşteriler mesaj atmadan boş saati seçip randevu alsın.",
    keywords: ["randevu linki", "randevu linki oluşturma", "instagram randevu linki", "online randevu linki", "randevu qr kod", "google randevu linki"],
    eyebrow: "Tek bağlantı",
    h1: "Randevu linki: Instagram'dan gelen müşteri mesaj atmadan randevu alsın",
    lead: "\"Yarın 3'te yer var mı?\" mesajlarına tek tek cevap vermek yerine müşteriye randevu linkinizi gönderin. Bağlantıda hizmetleriniz, fiyatlarınız ve gerçek boş saatleriniz görünür; müşteri seçer, onaylar, biter.",
    blocks: [
      {
        h: "Randevu linkinizi nereye koymalısınız?",
        list: [
          "Instagram biyografisi ve 'Rezervasyon yap' düğmesi",
          "Google işletme profilinizdeki randevu bağlantısı alanı",
          "WhatsApp Business otomatik yanıtı ve durum paylaşımları",
          "Dükkân camı, ayna kenarı ve kartvizitte QR kod",
          "Web siteniz ve e-posta imzanız",
        ],
      },
      {
        h: "Link nasıl oluşturulur?",
        steps: [
          "SeninRandevun'da ücretsiz işletme hesabı açın.",
          "Hizmetlerinizi ve çalışma saatlerinizi ekleyin.",
          "Panelde size özel bağlantıyı ve QR kodu kopyalayın ya da indirin; istediğiniz yere yapıştırın.",
        ],
      },
    ],
    faq: [
      { question: "Randevu linki ücretsiz mi?", answer: "30 günlük ücretsiz denemede randevu linki ve QR kod dahil tüm özellikler açıktır." },
      { question: "Link adresinde işletmemin adı yazar mı?", answer: "Evet. Bağlantı işletmenizin adından oluşan kısa ve okunaklı bir adrestir." },
    ],
    related: ["/rehber/instagram-randevu-linki-ekleme", "/randevu-sistemi", "/rehber/whatsapp-randevu-mu-online-randevu-mu"],
    published: D,
    updated: D,
  },
];
