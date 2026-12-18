'use strict';
// 示范题库：Sejarah Tingkatan 4 · Bab 1 Warisan Negara Bangsa（50 题）
// 来源：Percubaan SPM 2023 Kertas 1（多州）+ OBJ T4 Bab 1（SMK Padungan）
const sampleQuestions = [
 {
  "type": "choice",
  "text": "[Percubaan 2023] Kesultanan Melayu Melaka berjaya meluaskan pengaruh ke kerajaan berikut:\nRokan • Pahang • Inderagiri\nBagaimanakah Melaka memperoleh kerajaan tersebut?",
  "options": [
   "Pertuanan",
   "Peperangan",
   "Perkahwinan",
   "Persahabatan"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_1"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Apakah tugas pembesar peringkat jajahan Kesultanan Melayu Melaka?",
  "options": [
   "Ketua turus angkatan tentera",
   "Mengurus perbendaharaan",
   "Pemangku sultan",
   "Mengutip cukai"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_2"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Hukum Kanun Melaka turut memberi perhatian kepada isu kekeluargaan. Mengapakah isu tersebut diberi perhatian?",
  "options": [
   "Mengelakkan masalah keruntuhan akhlak",
   "Menjaga keharmonian dalam keluarga",
   "Memastikan adat perkahwinan dipatuhi",
   "Mewajibkan ketua keluarga memainkan peranannya"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_3"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Apakah peranan pembesar dalam pemerintahan Kesultanan Melayu Melaka?",
  "options": [
   "Menggubal undang-undang",
   "Menjalin hubungan diplomatik",
   "Memelihara keamanan kawasan",
   "Menghadiri majlis gotong-royong"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_4"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Peranan Bendahara:\n• Ketua pentadbir\n• Pemangku sultan\n• X\nApakah X?",
  "options": [
   "Ketua turus angkatan tentera",
   "Pengurus perbendaharaan",
   "Pengawal peribadi raja",
   "Ketua keselamatan kota"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_5"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Kesultanan Melayu Melaka mengamalkan sistem pentadbiran pusat dan jajahan. Sistem tersebut menggambarkan …",
  "options": [
   "kepentingan sistem peperiksaan",
   "kebijaksanaan pemerintah",
   "keperluan tenaga asing",
   "kekuatan ketenteraan"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_6"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Dalam Sistem Pembesar Empat Lipatan, keselamatan kota Melaka terletak di bawah tanggungjawab …",
  "options": [
   "Temenggung",
   "Syahbandar",
   "Laksamana",
   "Bendahara"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_7"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Undang-undang Laut Melaka Fasal 13.1: Nakhoda diberi keutamaan untuk berniaga selama 4 hari. Mengapakah nakhoda diberi keistimewaan tersebut?",
  "options": [
   "Sebagai wakil kerajaan",
   "Khuatir berlaku penipuan",
   "Ibarat raja dalam pelayaran",
   "Penghormatan daripada pedagang"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_8"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Nobat • Regalia • Cop mohor\nApakah kepentingan alat kebesaran tersebut?",
  "options": [
   "Menjadi hantaran perkahwinan",
   "Merupakan bahan perdagangan",
   "Membuktikan kekuatan kerajaan",
   "Melambangkan kedaulatan pemerintah"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_9"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Temenggung: menjaga keselamatan kota Melaka.\nLaksamana: X\nApakah X?",
  "options": [
   "Mengetuai utusan luar",
   "Mengutip cukai pelabuhan",
   "Menjadi panglima angkatan laut",
   "Mengawal perbendaharaan negara"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_10"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Ciri negara bangsa kerajaan Alam Melayu:\nRaja • X • Wilayah pengaruh • Rakyat\nApakah X?",
  "options": [
   "Daulat",
   "Pembesar",
   "Undang-undang",
   "Lambang kebesaran"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_11"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Kesultanan Melayu Melaka mempunyai pentadbiran yang sistematik. Apakah sistem pentadbiran tersebut?",
  "options": [
   "Pembesar Empat Lipatan",
   "Pemerintahan tempatan",
   "Raja Berperlembagaan",
   "Pentadbiran wilayah"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_12"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Apakah peranan Laksamana dalam Sistem Pembesar Empat Lipatan?",
  "options": [
   "Mengutip cukai",
   "Mengurus perbendaharaan",
   "Menjaga keamanan di darat",
   "Menjaga keselamatan di laut"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_13"
 },
 {
  "type": "choice",
  "text": "[Percubaan 2023] Apakah peranan rakyat kepada pemerintah pada zaman Kesultanan Melayu Melaka?",
  "options": [
   "Memberi kesetiaan",
   "Menjamin keselamatan",
   "Mengukuhkan perpaduan",
   "Memelihara keamanan"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_14"
 },
 {
  "type": "choice",
  "text": "Raja Champa dianggap sebagai pemerintah yang suci. Raja tersebut dikaitkan dengan …",
  "options": [
   "Dewa Siva",
   "Dewa Raja",
   "Dewa Vishnu",
   "Dewa Krishna"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_15"
 },
 {
  "type": "choice",
  "text": "Undang-undang Kutara Manawa telah diguna pakai di kerajaan …",
  "options": [
   "Funan",
   "Srivijaya",
   "Majapahit",
   "Kedah Tua"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_16"
 },
 {
  "type": "choice",
  "text": "Raja di kerajaan Alam Melayu mendapat penghormatan yang tinggi daripada rakyat. Mengapa?",
  "options": [
   "Merupakan tonggak utama kerajaan",
   "Menjadi perantara dengan pembesar",
   "Mengelakkan pencerobohan kuasa luar",
   "Memelihara kebajikan di kawasan pegangan"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_17"
 },
 {
  "type": "image",
  "text": "Gambar ini ialah sebuah inskripsi di kerajaan Srivijaya. Mengapakah Raja Srivijaya membina inskripsi tersebut?",
  "options": [
   "Lokasi pembesar mengutip cukai",
   "Tempat upacara taat setia rakyat",
   "Tempat penyebaran agama Hindu",
   "Lokasi pengesahan daripada tuhan"
  ],
  "answer": 1,
  "image": "data:image/jpeg;base64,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",
  "id": "sejb1_18"
 },
 {
  "type": "choice",
  "text": "Sebuah kerajaan di Tanah Melayu telah mewarisi asas negara bangsa daripada kerajaan Srivijaya. Apakah kerajaan tersebut?",
  "options": [
   "Perlis",
   "Melaka",
   "Selangor",
   "Terengganu"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_19"
 },
 {
  "type": "choice",
  "text": "Kesultanan Johor-Riau berjaya mengukuhkan ciri-ciri negara bangsa kerajaan Alam Melayu. Bagaimanakah tindakan kesultanan tersebut?",
  "options": [
   "Mengeratkan hubungan luar",
   "Menjalankan perluasan kuasa",
   "Menekankan kepentingan Islam",
   "Mengelakkan campur tangan Barat"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_20"
 },
 {
  "type": "choice",
  "text": "Ciri negara bangsa Kesultanan Melayu Melaka: KERAJAAN. Apakah bukti yang menyokong pernyataan tersebut?",
  "options": [
   "Kewujudan raja",
   "Ketaatan rakyat",
   "Kewujudan pembesar",
   "Kemajuan perdagangan"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_21"
 },
 {
  "type": "choice",
  "text": "Gelaran pemerintah Melaka:\nSebelum kedatangan Islam: Raja\nSelepas kedatangan Islam: X\nApakah X?",
  "options": [
   "Datu",
   "Sultan",
   "Yamtuan",
   "Yang Dipertuan"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_22"
 },
 {
  "type": "choice",
  "text": "Orang Laut • Orang Melaka\nRakyat tersebut terdapat dalam kerajaan Alam Melayu yang manakah?",
  "options": [
   "Kesultanan Pahang",
   "Kesultanan Kelantan",
   "Kesultanan Johor-Riau",
   "Kesultanan Melayu Melaka"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_23"
 },
 {
  "type": "choice",
  "text": "Ciri negara bangsa Kesultanan Melayu Melaka: KEDAULATAN. Apakah kepentingan ciri tersebut?",
  "options": [
   "Pembesar dilantik oleh sultan",
   "Sultan dapat mengawal rakyat",
   "Rakyat mematuhi undang-undang",
   "Pentadbiran pusat berjalan lancar"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_24"
 },
 {
  "type": "choice",
  "text": "Kerajaan Majapahit menghadiahkan Siantan kepada Sultan Mansur Shah. Mengapakah Majapahit bertindak demikian?",
  "options": [
   "Merapatkan hubungan persahabatan",
   "Mengelakkan penaklukan Melaka",
   "Sultan Mansur Shah mengahwini Puteri Majapahit",
   "Menyebarkan agama Islam"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_25"
 },
 {
  "type": "choice",
  "text": "Kedah • Patani • Lingga merupakan wilayah naungan Melaka. Apakah tindakan wilayah tersebut terhadap Kesultanan Melayu Melaka?",
  "options": [
   "Membina istana",
   "Menerima ketuanan",
   "Menyerah bunga emas",
   "Memberi kerahan tenaga"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_26"
 },
 {
  "type": "choice",
  "text": "Bagaimanakah Kesultanan Melayu Melaka memperoleh wilayah naungan?\nI Persahabatan\nII Perkahwinan\nIII Peperangan\nIV Perdagangan",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_27"
 },
 {
  "type": "choice",
  "text": "Undang-undang Pahang • Undang-undang 99 Perak\nApakah persamaan sistem perundangan tersebut?",
  "options": [
   "Mengamalkan upacara kesetiaan kepada raja",
   "Menerima pengiktirafan daripada Dinasti Ming",
   "Mewarisi perundangan Kesultanan Melayu Melaka",
   "Meluaskan pengaruh melalui hubungan persahabatan"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_28"
 },
 {
  "type": "image",
  "text": "Gambar ini ialah cap mohor Kesultanan Melayu Melaka. Apakah fungsi cap mohor tersebut?",
  "options": [
   "Menjadi identiti sultan",
   "Mengakui kedaulatan sultan",
   "Mengukuhkan kekuasaan sultan",
   "Mengesahkan arahan sultan"
  ],
  "answer": 3,
  "image": "data:image/jpeg;base64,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",
  "id": "sejb1_29"
 },
 {
  "type": "choice",
  "text": "Sultan Melaka memberikan kuasa pentadbiran kepada Pembesar Berempat. Apakah kuasa pentadbiran yang diterima?\nI Pulau\nII Sungai\nIII Daerah\nIV Kampung",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_30"
 },
 {
  "type": "choice",
  "text": "Pembesar Berempat di Melaka memperoleh kawasan pegangan. Bagaimanakah kawasan pegangan tersebut diperoleh?",
  "options": [
   "Perluasan kuasa",
   "Pengurniaan sultan",
   "Hubungan diplomatik",
   "Hubungan keagamaan"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_31"
 },
 {
  "type": "choice",
  "text": "Siapakah pembesar lain yang membantu pentadbiran Kesultanan Melayu Melaka?\nI Bentara\nII Lembaga\nIII Ketua Adat\nIV Orang Kaya",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_32"
 },
 {
  "type": "choice",
  "text": "Penasihat sultan • Pemangku sultan • Ketua turus angkatan tentera\nApakah jawatan tersebut?",
  "options": [
   "Bendahara",
   "Laksamana",
   "Syahbandar",
   "Temenggung"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_33"
 },
 {
  "type": "choice",
  "text": "Apakah punca kewangan Kesultanan Melayu Melaka?\nI Bayaran ufti\nII Hasil pertanian\nIII Rampasan perang\nIV Urusan perdagangan",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_34"
 },
 {
  "type": "choice",
  "text": "Pilih pasangan yang BETUL tentang tugas pembesar Kesultanan Melayu Melaka.",
  "options": [
   "Laksamana – menguruskan perbendaharaan",
   "Syahbandar – panglima angkatan tentera",
   "Temenggung – menjaga keselamatan kota Melaka",
   "Penghulu Bendahari – mengutip cukai di pelabuhan"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_35"
 },
 {
  "type": "choice",
  "text": "Pembesar peringkat jajahan menguruskan pentadbiran di daerah dan kampung. Siapakah yang melantik pembesar tersebut?",
  "options": [
   "Bentara",
   "Kerabat diraja",
   "Orang Kaya",
   "Sultan dan Pembesar Berempat"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_36"
 },
 {
  "type": "choice",
  "text": "Hukuman yang dijatuhkan kepada rakyat Melaka yang ingkar arahan dan memalsukan titah sultan ialah …",
  "options": [
   "Bayar denda",
   "Kerahan tenaga",
   "Buang negeri",
   "Hukuman bunuh"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_37"
 },
 {
  "type": "choice",
  "text": "Hukum Kanun Melaka menetapkan hukuman setimpal terhadap perbuatan jenayah. Apakah jenis jenayah tersebut?",
  "options": [
   "Berjudi",
   "Mencuri",
   "Menipu",
   "Bergaduh"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_38"
 },
 {
  "type": "choice",
  "text": "Hukum Kanun Melaka terdiri daripada 44 fasal. Apakah kandungan Fasal 1?",
  "options": [
   "Jenayah",
   "Ekonomi",
   "Peranan sultan",
   "Isu kekeluargaan"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_39"
 },
 {
  "type": "choice",
  "text": "Hukum Kanun Melaka: dalam isu kekeluargaan, terdapat larangan kepada hamba abdi dan wanita. Apakah larangan tersebut?",
  "options": [
   "Membayar cukai",
   "Menjalankan urus niaga",
   "Menjadi saksi nikah",
   "Menguruskan pelayaran"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_40"
 },
 {
  "type": "choice",
  "text": "Fasal 30 Hukum Kanun Melaka: apakah ciri-ciri urus niaga yang perlu dipatuhi peniaga?\nI Melarang riba\nII Melafaz niat jual beli\nIII Membenarkan hutang\nIV Mempunyai barang dagangan",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_41"
 },
 {
  "type": "choice",
  "text": "Apakah ciri perdagangan Islam yang ditetapkan dalam Hukum Kanun Melaka?",
  "options": [
   "Pengamalan jimat cermat",
   "Penubuhan baitulmal",
   "Pembayaran zakat",
   "Pengharaman riba"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_42"
 },
 {
  "type": "choice",
  "text": "Nakhoda Jenal • Nakhoda Diri • Nakhoda Sahak\nApakah persamaan sumbangan mereka?",
  "options": [
   "Menguasai ilmu pelayaran laut dalam",
   "Mengelakkan campur tangan kuasa asing",
   "Memodenkan urusan pengutipan cukai",
   "Mengusahakan Undang-undang Laut Melaka"
  ],
  "answer": 3,
  "image": "",
  "id": "sejb1_43"
 },
 {
  "type": "choice",
  "text": "Fasal 13.1 Undang-undang Laut Melaka: nakhoda diberi keutamaan untuk berniaga mengikut tempoh yang dibenarkan. Berapa lama?",
  "options": [
   "2 hari",
   "4 hari",
   "3 hari",
   "5 hari"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_44"
 },
 {
  "type": "choice",
  "text": "Undang-undang Laut Melaka mengenakan hukuman terhadap jenayah di atas kapal. Apakah jenayah tersebut?",
  "options": [
   "Bergaduh",
   "Mencuri",
   "Menipu",
   "Berjudi"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_45"
 },
 {
  "type": "choice",
  "text": "Apakah ilmu pelayaran yang menjadi rujukan malim?\nI Ketahanan kapal\nII Keadaan ombak\nIII Kedudukan bulan\nIV Kedalaman lautan",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 2,
  "image": "",
  "id": "sejb1_46"
 },
 {
  "type": "choice",
  "text": "Menurut Fasal 9 Undang-undang Laut Melaka, malim yang lalai sehingga menyebabkan pelanggaran dan kerosakan akan dijatuhi hukuman …",
  "options": [
   "dibunuh",
   "dibuang negeri",
   "dilucutkan jawatan",
   "diturunkan pangkat"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_47"
 },
 {
  "type": "choice",
  "text": "Pembesar Melaka mengutip hasil daripada rakyat. Bagaimanakah kutipan hasil tersebut dilakukan?",
  "options": [
   "Sistem paksa",
   "Sistem serah",
   "Sistem kerah",
   "Sistem titah"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_48"
 },
 {
  "type": "choice",
  "text": "Pilih jawapan yang BETUL tentang golongan pemerintah dalam Kesultanan Melayu Melaka.\nI Ulama\nII Pembesar\nIII Pedagang\nIV Sasterawan",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 0,
  "image": "",
  "id": "sejb1_49"
 },
 {
  "type": "choice",
  "text": "Apakah jenis hamba dalam Kesultanan Melayu Melaka?\nI Hamba biasa\nII Hamba perang\nIII Hamba tawanan\nIV Hamba berhutang",
  "options": [
   "I dan II",
   "I dan IV",
   "II dan III",
   "III dan IV"
  ],
  "answer": 1,
  "image": "",
  "id": "sejb1_50"
 }
];

module.exports = { sampleQuestions };
