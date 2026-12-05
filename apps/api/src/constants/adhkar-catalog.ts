import type { AdhkarCategory } from '@routine/shared';

export interface AdhkarCatalogItem {
  id: string;
  category: AdhkarCategory;
  titleAr: string;
  titleEn: string;
  arabicText: string;
  englishTranslation: string;
  targetCount: number;
  sourceAr: string;
  sourceEn: string;
}

export const ADHKAR_CATALOG: readonly AdhkarCatalogItem[] = [
  // Morning Adhkar
  {
    id: 'morning-kursi',
    category: 'morning',
    titleAr: 'آية الكرسي',
    titleEn: 'Ayat al-Kursi',
    arabicText:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    englishTranslation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth.',
    targetCount: 1,
    sourceAr: 'سورة البقرة: ٢٥٥',
    sourceEn: 'Quran — Al-Baqarah 2:255',
  },
  {
    id: 'morning-muawwidhat',
    category: 'morning',
    titleAr: 'المعوّذات وسورة الإخلاص',
    titleEn: 'Al-Ikhlas, Al-Falaq & An-Nas',
    arabicText:
      'قراءة سورة الإخلاص، وسورة الفلق، وسورة الناس ثلاث مرات في الصباح.',
    englishTranslation:
      'Recite Surah Al-Ikhlas, Surah Al-Falaq, and Surah An-Nas three times each in the morning.',
    targetCount: 3,
    sourceAr: 'سنن أبي داود والترمذي',
    sourceEn: 'Sunan Abi Dawud & At-Tirmidhi',
  },
  {
    id: 'morning-sayyid',
    category: 'morning',
    titleAr: 'سيد الاستغفار',
    titleEn: 'Sayyid al-Istighfar',
    arabicText:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    englishTranslation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for none can forgive sins except You.',
    targetCount: 1,
    sourceAr: 'صحيح البخاري (٦٣٠٦)',
    sourceEn: 'Sahih al-Bukhari (6306)',
  },
  {
    id: 'morning-asbahna',
    category: 'morning',
    titleAr: 'أصبحنا وأصبح الملك لله',
    titleEn: 'Morning Sovereignty Remembrance',
    arabicText:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    englishTranslation:
      'We have entered the morning and the dominion belongs to Allah, and all praise is due to Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs the dominion and praise, and He is over all things competent.',
    targetCount: 1,
    sourceAr: 'صحيح مسلم (٢٧٢٣)',
    sourceEn: 'Sahih Muslim (2723)',
  },
  {
    id: 'morning-tasbih',
    category: 'morning',
    titleAr: 'سبحان الله وبحمده',
    titleEn: 'Glory and Praise to Allah',
    arabicText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    englishTranslation: 'Glory be to Allah and praise be to Him.',
    targetCount: 100,
    sourceAr: 'صحيح مسلم (٢٦٩٢)',
    sourceEn: 'Sahih Muslim (2692)',
  },

  // Evening Adhkar
  {
    id: 'evening-kursi',
    category: 'evening',
    titleAr: 'آية الكرسي',
    titleEn: 'Ayat al-Kursi',
    arabicText:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    englishTranslation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth.',
    targetCount: 1,
    sourceAr: 'سورة البقرة: ٢٥٥',
    sourceEn: 'Quran — Al-Baqarah 2:255',
  },
  {
    id: 'evening-muawwidhat',
    category: 'evening',
    titleAr: 'المعوّذات وسورة الإخلاص',
    titleEn: 'Al-Ikhlas, Al-Falaq & An-Nas',
    arabicText:
      'قراءة سورة الإخلاص، وسورة الفلق، وسورة الناس ثلاث مرات في المساء.',
    englishTranslation:
      'Recite Surah Al-Ikhlas, Surah Al-Falaq, and Surah An-Nas three times each in the evening.',
    targetCount: 3,
    sourceAr: 'سنن أبي داود والترمذي',
    sourceEn: 'Sunan Abi Dawud & At-Tirmidhi',
  },
  {
    id: 'evening-sayyid',
    category: 'evening',
    titleAr: 'سيد الاستغفار',
    titleEn: 'Sayyid al-Istighfar',
    arabicText:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    englishTranslation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can.',
    targetCount: 1,
    sourceAr: 'صحيح البخاري (٦٣٠٦)',
    sourceEn: 'Sahih al-Bukhari (6306)',
  },
  {
    id: 'evening-amsayna',
    category: 'evening',
    titleAr: 'أمسينا وأمسى الملك لله',
    titleEn: 'Evening Sovereignty Remembrance',
    arabicText:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    englishTranslation:
      'We have entered the evening and the dominion belongs to Allah, and all praise is due to Allah. None has the right to be worshipped except Allah alone, without partner.',
    targetCount: 1,
    sourceAr: 'صحيح مسلم (٢٧٢٣)',
    sourceEn: 'Sahih Muslim (2723)',
  },
  {
    id: 'evening-tasbih',
    category: 'evening',
    titleAr: 'سبحان الله وبحمده',
    titleEn: 'Glory and Praise to Allah',
    arabicText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    englishTranslation: 'Glory be to Allah and praise be to Him.',
    targetCount: 100,
    sourceAr: 'صحيح مسلم (٢٦٩٢)',
    sourceEn: 'Sahih Muslim (2692)',
  },

  // Sleep Adhkar
  {
    id: 'sleep-kursi',
    category: 'sleep',
    titleAr: 'آية الكرسي قبل النوم',
    titleEn: 'Ayat al-Kursi Before Sleep',
    arabicText:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    englishTranslation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence.',
    targetCount: 1,
    sourceAr: 'صحيح البخاري (٢٣١١)',
    sourceEn: 'Sahih al-Bukhari (2311)',
  },
  {
    id: 'sleep-muawwidhat',
    category: 'sleep',
    titleAr: 'المعوّذات وسورة الإخلاص',
    titleEn: 'Al-Ikhlas, Al-Falaq & An-Nas',
    arabicText: 'قراءة الإخلاص والفلق والناس ثلاث مرات والنفث في الكفين ومسح ما استطاع من الجسد.',
    englishTranslation:
      'Recite Surah Al-Ikhlas, Al-Falaq, and An-Nas three times into the palms and wipe over the body.',
    targetCount: 3,
    sourceAr: 'صحيح البخاري (٥٠١٧)',
    sourceEn: 'Sahih al-Bukhari (5017)',
  },
  {
    id: 'sleep-bismika',
    category: 'sleep',
    titleAr: 'باسمك ربي وضعت جنبي',
    titleEn: 'In Your Name, My Lord, I Lie Down',
    arabicText:
      'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
    englishTranslation:
      'In Your name, my Lord, I lie down, and in Your name I rise. If You should take my soul then have mercy upon it, and if You should return it then protect it as You protect Your righteous servants.',
    targetCount: 1,
    sourceAr: 'صحيح البخاري (٦٣٢٠) ومسلم (٢٧١٤)',
    sourceEn: 'Sahih al-Bukhari (6320) & Muslim (2714)',
  },
  {
    id: 'sleep-tasbih-subhan',
    category: 'sleep',
    titleAr: 'سبحان الله',
    titleEn: 'SubhanAllah (33x)',
    arabicText: 'سُبْحَانَ اللَّهِ',
    englishTranslation: 'Glory be to Allah.',
    targetCount: 33,
    sourceAr: 'صحيح البخاري (٣٧٠٥) ومسلم (٢٧٢٧)',
    sourceEn: 'Sahih al-Bukhari (3705) & Muslim (2727)',
  },
  {
    id: 'sleep-tasbih-hamd',
    category: 'sleep',
    titleAr: 'الحمد لله',
    titleEn: 'Alhamdulillah (33x)',
    arabicText: 'الْحَمْدُ لِلَّهِ',
    englishTranslation: 'All praise is due to Allah.',
    targetCount: 33,
    sourceAr: 'صحيح البخاري (٣٧٠٥) ومسلم (٢٧٢٧)',
    sourceEn: 'Sahih al-Bukhari (3705) & Muslim (2727)',
  },
  {
    id: 'sleep-tasbih-akbar',
    category: 'sleep',
    titleAr: 'الله أكبر',
    titleEn: 'Allahu Akbar (34x)',
    arabicText: 'اللَّهُ أَكْبَرُ',
    englishTranslation: 'Allah is the Greatest.',
    targetCount: 34,
    sourceAr: 'صحيح البخاري (٣٧٠٥) ومسلم (٢٧٢٧)',
    sourceEn: 'Sahih al-Bukhari (3705) & Muslim (2727)',
  },
];

export function getAdhkarByCategory(category: AdhkarCategory): AdhkarCatalogItem[] {
  return ADHKAR_CATALOG.filter((item) => item.category === category);
}

export function findAdhkarCatalogItem(
  category: AdhkarCategory,
  dhikrId: string,
): AdhkarCatalogItem | undefined {
  return ADHKAR_CATALOG.find((item) => item.category === category && item.id === dhikrId);
}
