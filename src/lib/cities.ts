import type { provinces } from "../app/admin/(panel)/chapters/options.ts";

// The one list of cities for every form. Each name appears once; add a missing city under its province.
export const citiesByProvince: Record<(typeof provinces)[number], readonly string[]> = {
  "Punjab": ["Ahmadpur East", "Arifwala", "Attock", "Bahawalnagar", "Bahawalpur", "Bhakkar", "Bhalwal", "Burewala", "Chakwal", "Chiniot", "Chishtian", "Daska", "Dera Ghazi Khan", "Faisalabad", "Gojra", "Gujar Khan", "Gujranwala", "Gujrat", "Hafizabad", "Haroonabad", "Hasilpur", "Jampur", "Jaranwala", "Jauharabad", "Jhang", "Jhelum", "Kabirwala", "Kamalia", "Kamoke", "Kasur", "Khanewal", "Khanpur", "Kharian", "Khushab", "Kot Addu", "Lahore", "Layyah", "Lodhran", "Mailsi", "Mandi Bahauddin", "Mian Channu", "Mianwali", "Multan", "Muridke", "Murree", "Muzaffargarh", "Nankana Sahib", "Narowal", "Okara", "Pakpattan", "Pattoki", "Rahim Yar Khan", "Rajanpur", "Rawalpindi", "Sadiqabad", "Sahiwal", "Sambrial", "Sargodha", "Sheikhupura", "Shujabad", "Sialkot", "Talagang", "Taunsa", "Taxila", "Toba Tek Singh", "Vehari", "Wah Cantt", "Wazirabad"],
  "Sindh": ["Badin", "Dadu", "Daharki", "Ghotki", "Hyderabad", "Jacobabad", "Jamshoro", "Kandhkot", "Karachi", "Khairpur", "Kotri", "Larkana", "Matiari", "Mirpur Khas", "Mirpur Mathelo", "Mithi", "Moro", "Naushahro Feroze", "Nawabshah", "Qambar", "Rohri", "Sanghar", "Sehwan", "Shahdadkot", "Shahdadpur", "Shikarpur", "Sujawal", "Sukkur", "Tando Adam", "Tando Allahyar", "Tando Muhammad Khan", "Thatta", "Umerkot"],
  "Khyber Pakhtunkhwa": ["Abbottabad", "Alpuri", "Bannu", "Batkhela", "Battagram", "Charsadda", "Chitral", "Daggar", "Dassu", "Dera Ismail Khan", "Dir", "Hangu", "Haripur", "Havelian", "Karak", "Khar", "Kohat", "Lakki Marwat", "Landi Kotal", "Mansehra", "Mardan", "Mingora", "Miranshah", "Nowshera", "Parachinar", "Peshawar", "Saidu Sharif", "Swabi", "Tank", "Timergara", "Topi", "Wana"],
  "Balochistan": ["Awaran", "Barkhan", "Chaman", "Dalbandin", "Dera Allah Yar", "Dera Bugti", "Dera Murad Jamali", "Gwadar", "Harnai", "Hub", "Kalat", "Kharan", "Khuzdar", "Kohlu", "Loralai", "Mastung", "Musakhel", "Nushki", "Ormara", "Panjgur", "Pasni", "Pishin", "Qila Abdullah", "Qila Saifullah", "Quetta", "Sibi", "Turbat", "Usta Muhammad", "Uthal", "Zhob", "Ziarat"],
  "Gilgit-Baltistan": ["Aliabad", "Astore", "Chilas", "Gahkuch", "Gilgit", "Karimabad", "Khaplu", "Shigar", "Skardu"],
  "Azad Jammu & Kashmir": ["Athmuqam", "Bagh", "Bhimber", "Dadyal", "Forward Kahuta", "Hajira", "Hattian Bala", "Kotli", "Mirpur", "Muzaffarabad", "Pallandri", "Rawalakot"],
  "Islamabad Capital Territory": ["Islamabad"],
};

export const cities = Object.values(citiesByProvince).flat();
