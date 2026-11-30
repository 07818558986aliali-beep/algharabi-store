// قائمة الأجهزة الأولية (150 جهازاً) — تُستورد مرة واحدة من لوحة التحكم ← أدوات ← استيراد الآن.
// تُضاف بدون أسعار، وتدخل الأسعار لكل جهاز من تبويب «قطع الغيار».
// الصيغة: [سنة, [موديلات...]]

const RAW = {
  Apple: [
    [2017, ["iPhone 8", "iPhone 8 Plus", "iPhone X"]],
    [2018, ["iPhone XS", "iPhone XS Max", "iPhone XR"]],
    [2019, ["iPhone 11", "iPhone 11 Pro", "iPhone 11 Pro Max"]],
    [2020, ["iPhone 12", "iPhone 12 Pro", "iPhone 12 Pro Max"]],
    [2021, ["iPhone 13", "iPhone 13 Pro", "iPhone 13 Pro Max"]],
    [2022, ["iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max"]],
    [2023, ["iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max"]],
    [2024, ["iPhone 16", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max"]],
    [2025, ["iPhone 17", "iPhone 17 Pro", "iPhone 17 Pro Max"]],
  ],
  Samsung: [
    [2018, ["Galaxy S9", "Galaxy S9+"]],
    [2019, ["Galaxy S10", "Galaxy S10+", "Galaxy A50"]],
    [2020, ["Galaxy S20", "Galaxy S20 Ultra", "Galaxy A51", "Galaxy A71"]],
    [2021, ["Galaxy S21", "Galaxy S21 Ultra", "Galaxy A12", "Galaxy A32", "Galaxy A52"]],
    [2022, ["Galaxy S22", "Galaxy S22 Ultra", "Galaxy A13", "Galaxy A33", "Galaxy A53"]],
    [2023, ["Galaxy S23", "Galaxy S23 Ultra", "Galaxy A14", "Galaxy A34", "Galaxy A54"]],
    [2024, ["Galaxy S24", "Galaxy S24 Ultra", "Galaxy A15", "Galaxy A35", "Galaxy A55"]],
    [2025, ["Galaxy S25", "Galaxy S25 Ultra", "Galaxy A16", "Galaxy A36", "Galaxy A56"]],
  ],
  Xiaomi: [
    [2019, ["Redmi Note 7"]],
    [2020, ["Redmi Note 9", "Redmi Note 9 Pro", "Poco X3"]],
    [2021, ["Redmi Note 10", "Redmi Note 10 Pro", "Poco X3 Pro"]],
    [2022, ["Redmi Note 11", "Redmi Note 11 Pro", "Poco X4 Pro"]],
    [2023, ["Redmi Note 12", "Redmi Note 12 Pro", "Poco X5 Pro", "Xiaomi 13"]],
    [2024, ["Redmi Note 13", "Redmi Note 13 Pro", "Poco X6 Pro", "Xiaomi 14"]],
    [2025, ["Redmi Note 14", "Redmi Note 14 Pro", "Poco X7 Pro", "Xiaomi 15"]],
  ],
  Huawei: [
    [2018, ["P20 Lite", "P20 Pro", "Mate 20 Pro"]],
    [2019, ["P30 Lite", "P30 Pro"]],
    [2020, ["P40 Lite", "P40 Pro", "Nova 7i"]],
    [2021, ["Nova 8i", "Nova 9"]],
    [2023, ["Nova 11"]],
    [2024, ["Nova 12", "Pura 70"]],
  ],
  Oppo: [
    [2018, ["F9"]],
    [2019, ["F11 Pro", "A9 (2019)"]],
    [2020, ["Reno 4", "A52"]],
    [2021, ["Reno 6", "A54"]],
    [2022, ["Reno 8", "A57 (2022)", "A96"]],
    [2023, ["Reno 10", "A78"]],
    [2024, ["Reno 12"]],
  ],
  Realme: [
    [2020, ["Realme 6", "Realme C11"]],
    [2021, ["Realme 8"]],
    [2022, ["Realme 9", "Realme C35"]],
    [2023, ["Realme 11", "Realme C55"]],
    [2024, ["Realme 12", "Realme C65"]],
    [2025, ["Realme 14"]],
  ],
  Infinix: [
    [2021, ["Hot 10", "Note 10"]],
    [2022, ["Hot 12", "Note 12"]],
    [2023, ["Hot 30", "Note 30"]],
    [2024, ["Hot 40", "Note 40"]],
    [2025, ["Hot 50", "Note 50"]],
  ],
  Tecno: [
    [2021, ["Spark 7"]],
    [2022, ["Spark 8", "Camon 19"]],
    [2023, ["Spark 10", "Camon 20"]],
    [2024, ["Spark 20", "Camon 30"]],
  ],
  Vivo: [
    [2020, ["V20"]],
    [2021, ["Y21", "V21"]],
    [2022, ["Y22", "V25"]],
    [2023, ["Y27", "V29"]],
    [2024, ["Y28", "V30"]],
  ],
  Nokia: [
    [2019, ["Nokia 6.2"]],
    [2021, ["Nokia G20"]],
  ],
};

export const SEED_MODELS = [];
for (const [brand, years] of Object.entries(RAW)) {
  for (const [year, list] of years) {
    for (const model of list) SEED_MODELS.push({ brand, model, year });
  }
}

export const BRANDS = Object.keys(RAW);
