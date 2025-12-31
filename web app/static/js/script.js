// script.js - Complete Updated Version

// DOM Elements
const fileInput = document.getElementById('fileInput');
const uploadArea = document.getElementById('uploadArea');
const imagePreview = document.getElementById('imagePreview');
const previewOverlay = document.getElementById('previewOverlay');
const analyzeBtn = document.getElementById('analyzeBtn');
const loading = document.getElementById('loading');
const resultsContainer = document.getElementById('resultsContainer');
const noResults = document.getElementById('noResults');
const reportsList = document.getElementById('reportsList');
const noReports = document.getElementById('noReports');
const messageContainer = document.getElementById('messageContainer');

// Map Variables
let map;
let userMarker;
let hospitalMarkers = [];
let userLocation = null;

// Sample data for eye hospitals in Bangladesh
const eyeHospitals = [
    { name: "Islamia Eye Hospital", lat: 23.8103, lng: 90.4125, address: "Dhaka", phone: "09610998333" },
    { name: "Chittagong Eye Infirmary & Training Complex", lat: 22.3569, lng: 91.7832, address: "Chittagong", phone: "+880 9643-133133" },
    { name: "Bangladesh Eye Hospital", lat: 23.7506, lng: 90.3932, address: "Dhaka", phone: "09666787878" },
    { name: "Sylhet Eye Hospital & Laser Centre", lat: 24.8962, lng: 91.8906, address: "Syed Plaza (2nd Floor), Multiplan Shahjalal City, Block-D/1, Upashahar, Sylhet", phone: "+880-1793-673094" },
    { name: "Khulna BNSB Eye Hospital", lat: 22.9038, lng: 89.5025, address: "P.O. Shiromoni-9204, Khulna, Bangladesh", phone: "+880-41-785588" },    { name: "Rangpur Eye Hospital", lat: 25.7439, lng: 89.2752, address: "Rangpur", phone: "+880-521-XXXXXXX" },
    { name: "Ispahani Islamia Eye Hospital & Institute", lat: 22.6985, lng: 90.3622, address: "274, Iqbalbagh, West Bogra Road, Barisal", phone: "+880-431-2176680" },
    { name: "Grameen GC Eye Care Hospital", lat: 22.6865, lng: 90.3581, address: "Belpark, Band Road, Barishal", phone: "+880-1730-058514" },
    { name: "Barishal Islami Eye Hospital", lat: 22.7214, lng: 90.3456, address: "Kashipur, Ichakata Road, Barishal", phone: "+880-1711-993953" },
    { name: "Islami Bank Hospital (Eye Dept)", lat: 22.6912, lng: 90.3675, address: "Band Road, Chandmari, Barishal", phone: "+880-1810-000121" },
    { name: "BellView Hospital & Medical Services (Eye Unit)", lat: 22.7011, lng: 90.3708, address: "114, Sadar Road, Barishal", phone: "+880-1733-063692" },
    { name: "Bangladesh Eye Hospital Rajshahi Ltd.", lat: 24.4131549, lng: 88.6097436, address: "Eye 10 Tower Aam Chattar, Airport Road, Rajshahi 6203", phone: "+880-9643-123123" },
    { name: "Makka Eye Hospital- Rajshahi", lat: 24.3673121, lng: 88.6070569, address: "76, Rajshahi 6000", phone: "+880-1730-429892" },
    { name: "Rajshahi Eye Hospital (BNSB)", lat: 24.3678972, lng: 88.599334, address: "9H9X+5P4, Rajshahi", phone: "+880-1896-049972" },
    { name: "Rajshahi Retina & Phaco Center", lat: 24.3700192, lng: 88.5876379, address: "Doctor's Tower, Medical Road, Rajshahi", phone: "N/A" },
    { name: "Lions Eye hospital", lat: 24.3673318, lng: 88.5898917, address: "9H8Q+WXJ, Rajshahi", phone: "+880-2588860056" },
    { name: "Dr. K. Zaman BNSB Eye Hospital", lat: 24.7493643, lng: 90.4041569, address: "Dhaka-Mymensingh Rd, Mymensingh", phone: "+880-1711-425635" },
    { name: "Parmita Eye Hospital", lat: 24.7468804, lng: 90.4084824, address: "Dhaka-Mymensingh Rd, Mymensingh", phone: "+880-1731-264058" },
    { name: "Sodesh Hospital (Pvt.) Limited", lat: 24.7356535, lng: 90.4077696, address: "298/2, Mymensingh 2200", phone: "+880-9666-777990" },
    { name: "Ali Reza Eye Clinic", lat: 24.7453466, lng: 90.4118914, address: "Bagmara Road, Vathaikashore, Mymensingh 2200", phone: "+880-1763-146414" },
    { name: "Mymensingh Eye Hospital And Retina Centar", lat: 24.7497874, lng: 90.4058882, address: "28 C Shehara Dhopakhola, Mymensingh", phone: "+880-1753-181676" },
    { name: "National Institute of Ophthalmology & Hospital", lat: 23.7745, lng: 90.3696, address: "Sher-E-Bangla Nagar, Dhaka-1207", phone: "+880-1730-591316" },
    { name: "Bangladesh Eye Hospital (Dhanmondi)", lat: 23.7495, lng: 90.3752, address: "78, Satmasjid Road, Dhanmondi, Dhaka-1209", phone: "10620" },
    { name: "Ispahani Islamia Eye Institute & Hospital", lat: 23.7547, lng: 90.3921, address: "116/C/2, Monipuripara, Farmgate, Dhaka-1215", phone: "+880-9610-998333" },
    { name: "Vision Eye Hospital", lat: 23.7485, lng: 90.3739, address: "1/1, Block-E, Lalmatia, Sat Masjid Road, Dhaka", phone: "+880-1787-659474" },
    { name: "OSB Eye Hospital", lat: 23.8052, lng: 90.3541, address: "Plot 7/1, Road 1, Section 2, Mirpur, Dhaka 1216", phone: "+880-2-9030277" },
    { name: "Harun Eye Foundation Hospital", lat: 23.7461, lng: 90.3801, address: "House 12/A, Road 2, Dhanmondi, Dhaka", phone: "+880-2-9663914" },
    { name: "Bangladesh Lions Eye Institute", lat: 23.8164, lng: 90.3644, address: "Begum Rokeya Sarani, Agargaon, Dhaka", phone: "+880-2-9118336" },
    { name: "Dhaka Eye Care Hospital", lat: 23.8698, lng: 90.3995, address: "24, Shahjalal Avenue, Sector 4, Uttara, Dhaka", phone: "+880-1788-666333" },
    { name: "Fashion Eye Hospital", lat: 23.7484, lng: 90.4031, address: "98/1, New Circular Road, Moghbazar, Dhaka", phone: "+880-1730-058514" },
    { name: "Z.H. Sikder Women's Medical College (Eye Dept)", lat: 23.7412, lng: 90.3341, address: "Monika Estate, Dhanmondi, Dhaka", phone: "+880-2-9669532" },
     { name: "Chattogram Eye Infirmary and Training Complex", lat: 22.3551, lng: 91.8021, address: "Pahartali, Chattogram", phone: "+880-31-659016" },
    { name: "Bangladesh Eye Hospital (Chattogram)", lat: 22.3592, lng: 91.8219, address: "Probartak Circle, Panchlaish, Chattogram", phone: "+880-1839-392525" },
    { name: "BNSB Jahurul Haque Eye Hospital", lat: 22.8661, lng: 91.0961, address: "Maijdee Court, Noakhali", phone: "+880-1711-143003" },
    { name: "Cox's Bazar Baitush Sharaf Hospital", lat: 21.4429, lng: 91.9806, address: "Main Road, Cox's Bazar", phone: "+880-341-63641" },
    { name: "Cumilla BNSB Eye Hospital", lat: 23.4611, lng: 91.1809, address: "Bagichagaon, Cumilla", phone: "+880-81-65444" },
     { name: "National Institute of Ophthalmology & Hospital", lat: 23.7745, lng: 90.3696, address: "Sher-E-Bangla Nagar, Dhaka-1207", phone: "+880-1730-591316" },
{ name: "Bangladesh Eye Hospital (Dhanmondi)", lat: 23.7495, lng: 90.3752, address: "78, Satmasjid Road, Dhanmondi, Dhaka", phone: "10620" },
{ name: "Ispahani Islamia Eye Institute & Hospital", lat: 23.7547, lng: 90.3921, address: "116/C/2, Monipuripara, Farmgate, Dhaka", phone: "+880-9610-998333" },
{ name: "Vision Eye Hospital", lat: 23.7485, lng: 90.3739, address: "229, Green Road, Dhanmondi, Dhaka", phone: "+880-9610-244123" },
{ name: "BNSB Dhaka Eye Hospital", lat: 23.8041, lng: 90.3521, address: "Plot-1, Road-1, Section-1, Mirpur, Dhaka", phone: "+880-2-8014476" },
{ name: "OSB Eye Hospital", lat: 23.8052, lng: 90.3541, address: "Plot 7/1, Road 1, Section 2, Mirpur, Dhaka", phone: "+880-2-9030277" },
{ name: "Harun Eye Foundation Hospital", lat: 23.7461, lng: 90.3801, address: "House 12/A, Road 2, Dhanmondi, Dhaka", phone: "+880-2-9663914" },
{ name: "Dhaka Eye Care Hospital (Uttara)", lat: 23.8698, lng: 90.3995, address: "32 Rabindra Sarani, Sector 7, Uttara, Dhaka", phone: "+880-1787-681500" },
{ name: "Al-Noor Eye Hospital", lat: 23.7512, lng: 90.3654, address: "1/9, Block-E, Lalmatia, Dhaka", phone: "+880-1324-254572" },
{ name: "Green Eye Hospital", lat: 23.7465, lng: 90.3745, address: "House 18, Road 7, Dhanmondi, Dhaka", phone: "+880-1770-408060" },
{ name: "Fashion Eye Hospital", lat: 23.7484, lng: 90.4031, address: "98/1, New Circular Road, Moghbazar, Dhaka", phone: "+880-2-9338986" },
{ name: "Bangladesh Lions Eye Institute", lat: 23.7761, lng: 90.3752, address: "Begum Rokeya Sarani, Agargaon, Dhaka", phone: "+880-2-9118336" },
{ name: "Evercare Hospital (Ophthalmology Dept)", lat: 23.8103, lng: 90.4312, address: "Plot 81, Block E, Bashundhara R/A, Dhaka", phone: "10678" },
{ name: "Square Hospital (Eye Center)", lat: 23.7529, lng: 90.3815, address: "18/F, Bir Uttam Qazi Nuruzzaman Sarak, Dhaka", phone: "10616" },
{ name: "Apollo Eye Care (Bashundhara)", lat: 23.8105, lng: 90.4310, address: "Bashundhara R/A, Dhaka", phone: "+880-2-8401661" },
{ name: "Dr. Mahbubur Rahman Eye Hospital", lat: 23.7531, lng: 90.3852, address: "Green Road, Dhaka", phone: "+880-1711-536441" },
{ name: "Laser Vision Center", lat: 23.7490, lng: 90.3750, address: "Road 27, Dhanmondi, Dhaka", phone: "+880-2-9144441" },
{ name: "Combined Military Hospital (Eye Dept)", lat: 23.8182, lng: 90.3956, address: "Dhaka Cantonment, Dhaka", phone: "+880-2-882770" },
{ name: "Birdem General Hospital (Eye Dept)", lat: 23.7388, lng: 90.3958, address: "Shahbagh, Dhaka", phone: "+880-2-8616641" },
{ name: "Dhaka Medical College (Eye Dept)", lat: 23.7258, lng: 90.3976, address: "Bakshibazar, Dhaka", phone: "+880-2-9663429" },
{ name: "Bangladesh Eye Hospital (Banani)", lat: 23.7915, lng: 90.4042, address: "138, Niharika Concord Tower, Road 4, Banani, Dhaka", phone: "+880-9613-880880" },
{ name: "Bangladesh Eye Hospital (Uttara)", lat: 23.8712, lng: 90.4001, address: "House 27, Sonargaon Janapath, Sector 7, Uttara", phone: "+880-9613-990990" },
{ name: "Bangladesh Eye Hospital (Malibagh)", lat: 23.7482, lng: 90.4121, address: "Gemcon Business Center, 255 New Circular Road", phone: "+880-9613-966966" },
{ name: "Bangladesh Eye Hospital (Zigatola)", lat: 23.7395, lng: 90.3742, address: "21/3 Zigatola, Dhanmondi, Dhaka", phone: "+880-9613-213213" },
{ name: "Bangladesh Eye Trust Hospital (Rayerbazar)", lat: 23.7415, lng: 90.3621, address: "32/10/Kh Sultangonj, Mohammadpur, Dhaka", phone: "+880-1709-611394" },
{ name: "Bangladesh Eye Hospital (Mirpur)", lat: 23.8085, lng: 90.3512, address: "Sumi Tower, 66 Zoo Road, Mirpur-2, Dhaka", phone: "+880-9610-989798" },
{ name: "Deen Mohammad Eye Hospital", lat: 23.7125, lng: 90.4012, address: "Siddique Bazar, Old Dhaka", phone: "+880-2-9556847" },
{ name: "Matuail Eye Hospital", lat: 23.7021, lng: 90.4651, address: "Matuail, Demra, Dhaka", phone: "+880-1711-000000" },
{ name: "Modern Eye Hospital", lat: 23.7510, lng: 90.3830, address: "Green Road, Dhanmondi, Dhaka", phone: "+880-1715-223344" },
{ name: "Sarker Eye Hospital", lat: 23.7852, lng: 90.3551, address: "Mirpur-1, Dhaka", phone: "+880-1712-334455" },
{ name: "City Hospital (Eye Unit)", lat: 23.7521, lng: 90.3712, address: "1/8, Block-E, Lalmatia, Dhaka", phone: "+880-2-8114339" },
{ name: "United Hospital (Eye Center)", lat: 23.8045, lng: 90.4158, address: "Plot 15, Road 71, Gulshan-2, Dhaka", phone: "+880-2-8836000" },
{ name: "Ahsania Mission Eye Hospital", lat: 23.8152, lng: 90.3510, address: "Mirpur-12, Dhaka", phone: "+880-2-9011195" },
{ name: "Ibn Sina Hospital (Eye Dept)", lat: 23.7482, lng: 90.3711, address: "House 48, Road 9/A, Dhanmondi, Dhaka", phone: "10615" },
{ name: "Labaid Specialized Hospital (Eye Unit)", lat: 23.7415, lng: 90.3821, address: "House 6, Road 4, Dhanmondi, Dhaka", phone: "10606" },
{ name: "Gazipur Eye Hospital", lat: 23.9991, lng: 90.4201, address: "Chandona Chowrasta, Gazipur", phone: "+880-1711-223344" },
{ name: "Ispahani Islamia Eye Hospital (Jamalpur)", lat: 24.9197, lng: 89.9451, address: "Jamalpur Sadar, Jamalpur", phone: "+880-1713-402030" },
{ name: "Sheikh Fazilatunnesa Mujib Eye Hospital", lat: 23.0125, lng: 89.8251, address: "Gopalganj Sadar, Gopalganj", phone: "+880-1769-957050" },
{ name: "Narayanganj Eye Hospital", lat: 23.6231, lng: 90.5012, address: "Chashara, Narayanganj", phone: "+880-1712-556677" },
{ name: "Tangail Eye Hospital (BNSB)", lat: 24.2501, lng: 89.9202, address: "Akurchur Road, Tangail", phone: "+880-1715-667788" },
{ name: "Narsingdi Eye Hospital", lat: 23.9231, lng: 90.7182, address: "Bhelanagar, Narsingdi", phone: "+880-1711-990011" },
{ name: "Manikganj Eye Clinic", lat: 23.8612, lng: 89.9982, address: "Manikganj Sadar", phone: "+880-1714-221133" },
{ name: "Kishoreganj Eye Hospital", lat: 24.4331, lng: 90.7812, address: "Kishoreganj Sadar", phone: "+880-1716-445566" },
{ name: "Faridpur Diabetic Eye Hospital", lat: 23.6061, lng: 89.8402, address: "Goalchamat, Faridpur", phone: "+880-631-64552" },
{ name: "Munshiganj Eye Center", lat: 23.5421, lng: 90.5312, address: "Munshiganj Sadar", phone: "+880-1718-332211" },
{ name: "Shariatpur Eye Clinic", lat: 23.2101, lng: 90.3501, address: "Shariatpur Sadar", phone: "+880-1719-445566" },
{ name: "Madaripur Eye Hospital", lat: 23.1701, lng: 90.2101, address: "Madaripur Sadar", phone: "+880-1720-556677" },
{ name: "Rajbari Eye Hospital", lat: 23.7501, lng: 89.6501, address: "Rajbari Sadar", phone: "+880-1721-667788" },
{ name: "Savar Eye Hospital", lat: 23.8441, lng: 90.2681, address: "Savar Bazar, Dhaka", phone: "+880-1711-887766" },
{ name: "Dhamrai Eye Hospital", lat: 23.9161, lng: 90.2102, address: "Dhamrai, Dhaka", phone: "+880-1712-990011" },
{ name: "Chittagong Eye Infirmary and Training Complex", lat: 22.3551, lng: 91.8021, address: "Zakir Hossain Road, Pahartali, Chattogram", phone: "+880-31-659017" },
{ name: "Bangladesh Eye Hospital (Chittagong)", lat: 22.3592, lng: 91.8219, address: "Probartak Circle, Panchlaish, Chattogram", phone: "+880-1839-392525" },
{ name: "Lions Charitable Eye Hospital", lat: 22.3486, lng: 91.8375, address: "Zakaria Street, Enayet Bazar, Chattogram", phone: "+880-31-615214" },
{ name: "Chevron Eye Hospital & Research Centre", lat: 22.3582, lng: 91.8225, address: "12/12, O.R. Nizam Road, Panchlaish, Chattogram", phone: "+880-1786-554976" },
{ name: "Baitush Sharaf Eye Hospital", lat: 22.3361, lng: 91.8122, address: "Dhaniala Para, Kadamtali, Chattogram", phone: "+880-31-2521741" },
{ name: "Chattogram Metropolitan Hospital (Eye Dept)", lat: 22.3585, lng: 91.8228, address: "698/752, O.R. Nizam Road, Chattogram", phone: "+880-1810-030998" },
{ name: "National Hospital Chittagong (Eye Unit)", lat: 22.3521, lng: 91.8256, address: "14/15 Mehedibag, Chattogram", phone: "+880-2333-357913" },
{ name: "Max Hospital & Diagnostic (Eye Center)", lat: 22.3525, lng: 91.8252, address: "35/36, Mehedibag Road, Chattogram", phone: "+880-1713-998199" },
{ name: "Chittagong Medical College Hospital (Eye Ward)", lat: 22.3595, lng: 91.8291, address: "K.B. Fazlul Kader Road, Chattogram", phone: "+880-31-619400" },
{ name: "Imperial Hospital (Ophthalmology Dept)", lat: 22.3444, lng: 91.7821, address: "Zakir Hossain Road, Pahartali, Chattogram", phone: "+880-9612-244244" },
{ name: "Evercare Hospital Chattogram (Eye Dept)", lat: 22.3951, lng: 91.8212, address: "Plot H1, Ananna Residential Area, Chattogram", phone: "+880-1313-771122" },
{ name: "SENSIV Eye Clinic", lat: 22.3461, lng: 91.8351, address: "14, Jamal Khan Road, Chattogram", phone: "+880-1711-761766" },
{ name: "Mount Adora Hospital (Eye Unit)", lat: 22.3562, lng: 91.8215, address: "Akbari Lane, Panchlaish, Chattogram", phone: "+880-1313-054500" },
{ name: "CSCR Hospital (Ophthalmology)", lat: 22.3578, lng: 91.8221, address: "1675/A, O.R. Nizam Road, Chattogram", phone: "+880-1819-310366" },
{ name: "Parkview Hospital (Eye Dept)", lat: 22.3591, lng: 91.8245, address: "94/103, Katalganj Road, Panchlaish, Chattogram", phone: "+880-1976-022333" },
{ name: "Memane Eye Clinic", lat: 22.3522, lng: 91.8341, address: "SS Khaled Road, Lalkhan Bazar, Chattogram", phone: "+880-31-638531" },
{ name: "Chattogram Maa-O-Shishu Hospital (Eye Unit)", lat: 22.3312, lng: 91.7925, address: "Agrabad, Chattogram", phone: "+880-31-2518731" },
{ name: "Shatadal Eye Hospital", lat: 22.3541, lng: 91.8152, address: "GEC Circle, Chattogram", phone: "+880-1711-000000" },
{ name: "Combined Military Hospital CMH (Eye Dept)", lat: 22.3912, lng: 91.8156, address: "Chittagong Cantonment, Chattogram", phone: "+880-31-681951" },
{ name: "Ustc Bangabandhu Memorial Hospital (Eye)", lat: 22.3568, lng: 91.8025, address: "Zakir Hossain Road, Chattogram", phone: "+880-31-659072" },
{ name: "General Hospital Chattogram (Eye Dept)", lat: 22.3341, lng: 91.8375, address: "Anderkilla, Chattogram", phone: "+880-31-615201" },
{ name: "Popular Diagnostic Eye Center", lat: 22.3598, lng: 91.8231, address: "Panchlaish R/A, Chattogram", phone: "+880-9613-787802" },
{ name: "LabAid Specialized (Eye Center)", lat: 22.3601, lng: 91.8235, address: "37, O.R. Nizam Road, Chattogram", phone: "10606" },
{ name: "Epic Healthcare (Eye Unit)", lat: 22.3594, lng: 91.8229, address: "Anderkilla/Panchlaish, Chattogram", phone: "+880-1984-499600" },
{ name: "Chittagong Baptist Trust Hospital (Eye)", lat: 22.3482, lng: 91.8211, address: "Kapashgola Road, Chawkbazar, Chattogram", phone: "+880-31-654064" },
{ name: "Cumilla BNSB Eye Hospital", lat: 23.4611, lng: 91.1809, address: "Bagichagaon, Cumilla", phone: "+880-81-65444" },
{ name: "Mazharul Haque BNSB Eye Hospital", lat: 23.2321, lng: 90.6631, address: "Cumilla Road, Chandpur", phone: "+880-1711-382345" },
{ name: "BNSB Jahurul Haque Eye Hospital", lat: 22.8661, lng: 91.0961, address: "Maijdee Court, Noakhali", phone: "+880-1711-143003" },
{ name: "Cox's Bazar Baitush Sharaf Hospital", lat: 21.4429, lng: 91.9806, address: "Main Road, Cox's Bazar", phone: "+880-341-63641" },
{ name: "Feni Diabetic Association Eye Hospital", lat: 23.0122, lng: 91.3985, address: "Sadar Hospital Road, Feni", phone: "+880-331-62325" },
{ name: "Lakshmipur Eye Hospital & Phaco Center", lat: 22.9451, lng: 90.8251, address: "Hospital Road, Lakshmipur", phone: "+880-1712-001122" },
{ name: "Brahmanbaria Sadar Hospital (Eye Dept)", lat: 23.9575, lng: 91.1111, address: "Sadar Hospital Road, Brahmanbaria", phone: "+880-851-58252" },
{ name: "Chandpur Diabetic Hospital (Eye Unit)", lat: 23.2351, lng: 90.6552, address: "Sarkarpara, Chandpur", phone: "+880-1715-667788" },
{ name: "Cox's Bazar Sadar Hospital (Eye Dept)", lat: 21.4431, lng: 91.9752, address: "Cox's Bazar Sadar", phone: "+880-341-63524" },
{ name: "Noakhali General Hospital (Eye Ward)", lat: 22.8611, lng: 91.1012, address: "Maijdee, Noakhali", phone: "+880-321-61401" },
{ name: "Comilla Medical College Hospital (Eye Dept)", lat: 23.4421, lng: 91.1952, address: "Kuchaitoli, Cumilla", phone: "+880-81-65561" },
{ name: "Khagrachari District Hospital (Eye Dept)", lat: 23.1021, lng: 91.9952, address: "Khagrachari Sadar", phone: "+880-371-61011" },
{ name: "Rangamati General Hospital (Eye Dept)", lat: 22.6451, lng: 92.1752, address: "Rangamati Sadar", phone: "+880-351-63116" },
{ name: "Bandarban District Hospital (Eye Dept)", lat: 22.1951, lng: 92.2152, address: "Bandarban Sadar", phone: "+880-361-62235" },
{ name: "Feni Heart & Eye Care Center", lat: 23.0152, lng: 91.4012, address: "Trunk Road, Feni", phone: "+880-1713-112233" },
{ name: "Comilla Eye Infirmary", lat: 23.4651, lng: 91.1821, address: "Kandirpar, Cumilla", phone: "+880-1712-445566" },
{ name: "Brahmanbaria Eye Hospital", lat: 23.9601, lng: 91.1051, address: "Poura Market, Brahmanbaria", phone: "+880-1711-224455" },
{ name: "Noakhali Eye Hospital (Private)", lat: 22.8701, lng: 91.0952, address: "Maijdee Bazar, Noakhali", phone: "+880-1714-332211" },
{ name: "Chandpur Eye Care Center", lat: 23.2312, lng: 90.6651, address: "Chitra Lekha Road, Chandpur", phone: "+880-1716-554433" },
{ name: "Chakaria Eye Hospital", lat: 21.7512, lng: 92.0751, address: "Chakaria, Cox's Bazar", phone: "+880-1811-223344" },
{ name: "Teknaf Vision Center", lat: 20.8651, lng: 92.2952, address: "Teknaf, Cox's Bazar", phone: "+880-1822-334455" },
{ name: "Hathazari Eye Clinic", lat: 22.5051, lng: 91.8052, address: "Hathazari Bus Stand, Chattogram", phone: "+880-1718-445566" },
{ name: "Patiya Eye Hospital", lat: 22.2951, lng: 91.9852, address: "Patiya, Chattogram", phone: "+880-1719-556677" },
{ name: "Lohagara Eye Center", lat: 22.0151, lng: 92.1052, address: "Lohagara, Chattogram", phone: "+880-1720-667788" },
{ name: "Anwara Eye Clinic", lat: 22.2151, lng: 91.9152, address: "Anwara, Chattogram", phone: "+880-1721-778899" },
{ name: "Noakhali 250 Bed General Hospital", lat: 22.8665, lng: 91.0968, address: "Maijdee, Noakhali", phone: "+880-321-61401" },
{ name: "Brahmanbaria 250 Bed District Sadar Hospital", lat: 23.9723, lng: 91.1091, address: "Sadar Hospital Road, Brahmanbaria", phone: "+880-851-58252" },
{ name: "Cox's Bazar 250 Bed District Sadar Hospital", lat: 21.4429, lng: 91.9806, address: "Hospital Road, Cox's Bazar", phone: "+880-341-63524" },
{ name: "Feni 250 Bed General Hospital", lat: 23.0135, lng: 91.3976, address: "Sadar Hospital Road, Feni", phone: "+880-331-62325" },
{ name: "Lakshmipur 250 Bed District Sadar Hospital", lat: 22.9451, lng: 90.8251, address: "Lakshmipur Sadar", phone: "+880-1712-001122" },
{ name: "Khulna Medical College Hospital", lat: 22.8211, lng: 89.5512, address: "Boyra Main Road, Khulna", phone: "+880-41-760350" },
{ name: "Jashore 250 Bed General Hospital", lat: 23.1668, lng: 89.2125, address: "Hospital Road, Jashore", phone: "+880-421-68502" },
{ name: "Patuakhali Medical College Hospital", lat: 22.3582, lng: 90.3341, address: "Sadar Road, Patuakhali", phone: "+880-441-62352" },
{ name: "Barguna 250 Bed General Hospital", lat: 22.1585, lng: 90.1264, address: "Barguna Sadar", phone: "+880-448-62312" },
{ name: "Kuakata 20 Bed Hospital", lat: 21.8174, lng: 90.1221, address: "Kuakata Beach Road, Patuakhali", phone: "N/A" },
{ name: "Shaheed Ziaur Rahman Medical College Hospital", lat: 24.8481, lng: 89.3731, address: "Silimpur, Bogura", phone: "+880-51-66045" },
{ name: "Pabna Mental Hospital", lat: 24.0125, lng: 89.2312, address: "Hemayetpur, Pabna", phone: "+880-731-66035" },
{ name: "M. Abdur Rahim Medical College Hospital", lat: 25.6291, lng: 88.6364, address: "Dinajpur Sadar", phone: "+880-531-65123" },
{ name: "Natore Modern Sadar Hospital", lat: 24.4121, lng: 88.9752, address: "Natore Sadar", phone: "+880-771-66524" },
{ name: "Panchagarh Modern Sadar Hospital", lat: 26.3312, lng: 88.5582, address: "Panchagarh Sadar", phone: "+880-568-61252" },
{ name: "Chapai Nawabganj 250 Bed District Hospital", lat: 24.5951, lng: 88.2712, address: "Sadar Hospital Road, Chapai Nawabganj", phone: "+880-781-55424" },
{ name: "Sylhet MAG Osmani Medical College Hospital", lat: 24.8997, lng: 91.8612, address: "Kajir Bazar Road, Sylhet", phone: "+880-821-713667" },
{ name: "Bangabandhu Sheikh Mujib Medical College Hospital", lat: 23.6061, lng: 89.8402, address: "Goalchamat, Faridpur", phone: "+880-631-64552" },
{ name: "Sheikh Sayera Khatun Medical College Hospital", lat: 23.0125, lng: 89.8251, address: "Gopalganj Sadar", phone: "+880-1769-957050" },
{ name: "Shahid Syed Nazrul Islam Medical College Hospital", lat: 24.4331, lng: 90.7812, address: "Kishoreganj Sadar", phone: "+880-941-61852" },
{ name: "Gausul Azam BNSB Eye Hospital", lat: 25.6354, lng: 88.6512, address: "Newtown, Housing Estate, Dinajpur", phone: "+880-531-64033" },
{ name: "GUK Eye Hospital (Dinajpur)", lat: 25.6212, lng: 88.6432, address: "Housing Mor, 7 No. Uposahor, Dinajpur", phone: "+880-1733-368138" },
{ name: "GUK Eye Hospital (Bogura)", lat: 24.8198, lng: 89.3662, address: "GUK Tower, Banani, Bogura", phone: "+880-1733-368138" },
{ name: "Pabna Eye Hospital & Phaco Center", lat: 24.0041, lng: 89.2461, address: "Pabna Sadar, Pabna", phone: "+880-1712-539083" },
{ name: "Natore Eye Clinic", lat: 24.4142, lng: 88.9721, address: "Natore Sadar, Natore", phone: "+880-1877-066762" },
{ name: "Pabna Diabetic Association Eye Hospital", lat: 24.0012, lng: 89.2385, address: "Laxmipur, Pabna", phone: "+880-731-65035" },
{ name: "Chapai Nawabganj Eye Hospital", lat: 24.5912, lng: 88.2712, address: "Sadar Hospital Road, Chapai Nawabganj", phone: "+880-1711-223344" },
{ name: "Panchagarh Eye Hospital", lat: 26.3352, lng: 88.5521, address: "Panchagarh Sadar, Panchagarh", phone: "+880-1711-334455" },
{ name: "Ad-din Eye Hospital (Jessore)", lat: 23.1512, lng: 89.2012, address: "Chanchra, Dalmil, Jashore", phone: "+880-1713-488435" },
{ name: "Anawara Hameda Eye Hospital", lat: 23.5982, lng: 89.8291, address: "West Khabaspur, Faridpur", phone: "+880-1711-062305" },
{ name: "Sheikh Fazilatunnesa Mujib Eye Hospital", lat: 23.0112, lng: 89.8245, address: "Gopalganj Sadar, Gopalganj", phone: "+880-1769-957050" },
{ name: "Kishoreganj Eye Hospital & Phaco Center", lat: 24.4382, lng: 90.7781, address: "Kishoreganj Sadar, Kishoreganj", phone: "+880-1711-223344" },
{ name: "Jessore Eye Hospital", lat: 23.1612, lng: 89.2152, address: "Gari Khana Road, Jashore", phone: "+880-421-65421" },
{ name: "Ahmad Eye Hospital", lat: 22.8642, lng: 91.0985, address: "Hospital Road, Maijdee Court, Noakhali", phone: "+880-1791-741479" },
{ name: "Feni Eye Hospital", lat: 23.0112, lng: 91.3991, address: "SSK Road, Feni", phone: "+880-1713-112233" },
{ name: "Lakshmipur Eye Hospital", lat: 22.9482, lng: 90.8291, address: "Lakshmipur Sadar, Lakshmipur", phone: "+880-1712-001122" },
{ name: "BNSB Patuakhali Eye Hospital", lat: 22.3552, lng: 90.3312, address: "Patuakhali Sadar, Patuakhali", phone: "+880-441-62352" },
{ name: "Barguna Eye Hospital", lat: 22.1521, lng: 90.1212, address: "Barguna Sadar, Barguna", phone: "+880-1711-445566" },
{ name: "Kuakata Vision Center", lat: 21.8152, lng: 90.1252, address: "Kuakata Beach Road, Patuakhali", phone: "N/A" },
{ name: "Sylhet Eye Hospital & Laser Centre", lat: 24.8962, lng: 91.8906, address: "Multiplan Shahjalal City, Upashahar, Sylhet", phone: "+880-1793-673094" },
{ name: "Moulvibazar BNSB Eye Hospital", lat: 24.4812, lng: 91.7612, address: "Mathiura, Moulvibazar", phone: "+880-861-52243" },
];

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    console.log('Initializing app...');
    
    // File input event listener
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop events
    if (uploadArea) {
        uploadArea.addEventListener('dragover', handleDragOver);
        uploadArea.addEventListener('dragleave', handleDragLeave);
        uploadArea.addEventListener('drop', handleDrop);
    }
    
    // Profile dropdown functionality
    initializeProfileDropdown();
    
    // Reports section functionality
    initializeReportsSection();
    
    // Map functionality
    initializeMapModal();
    
    // Load reports on startup if user is logged in
    if (document.querySelector('.user-dropdown')) {
        loadReports();
    }
    
    // Smooth scrolling for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                
                // If clicking reports link, load reports
                if (this.getAttribute('href') === '#reports') {
                    setTimeout(loadReports, 500);
                }
            }
        });
    });
}

// Profile Dropdown Functionality
function initializeProfileDropdown() {
    const userBtn = document.querySelector('.user-btn');
    const dropdownContent = document.querySelector('.dropdown-content');
    
    if (userBtn && dropdownContent) {
        userBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            dropdownContent.classList.toggle('active');
            
            // Rotate chevron icon
            const chevron = this.querySelector('.fa-chevron-down');
            if (chevron) {
                chevron.style.transform = dropdownContent.classList.contains('active') 
                    ? 'rotate(180deg)' 
                    : 'rotate(0deg)';
            }
        });

        // Close dropdown when clicking elsewhere
        document.addEventListener('click', function() {
            dropdownContent.classList.remove('active');
            const chevron = userBtn.querySelector('.fa-chevron-down');
            if (chevron) {
                chevron.style.transform = 'rotate(0deg)';
            }
        });

        // Prevent dropdown from closing when clicking inside it
        dropdownContent.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }
}

// Reports Section Functionality
function initializeReportsSection() {
    const reportsLink = document.querySelector('a[href="#reports"]');
    if (reportsLink) {
        reportsLink.addEventListener('click', function(e) {
            // Load reports when reports section is clicked
            setTimeout(loadReports, 300);
        });
    }
}

// Map Modal Functionality
function initializeMapModal() {
    const modal = document.getElementById('mapModal');
    const btn = document.getElementById('mapToggleBtn');
    const span = document.querySelector('.close-modal');
    
    if (!modal || !btn) return;
    
    // Open modal when button is clicked
    btn.addEventListener('click', function() {
        modal.style.display = 'block';
        // Initialize map if not already done
        if (!map) {
            setTimeout(initializeMap, 100);
        } else {
            // Refresh map when opened
            setTimeout(() => {
                map.invalidateSize();
            }, 100);
        }
    });
    
    // Close modal when X is clicked
    span.addEventListener('click', function() {
        modal.style.display = 'none';
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Locate user button
    const locateUserBtn = document.getElementById('locateUser');
    if (locateUserBtn) {
        locateUserBtn.addEventListener('click', locateUser);
    }
    
    // Refresh hospitals button
    const refreshHospitalsBtn = document.getElementById('refreshHospitals');
    if (refreshHospitalsBtn) {
        refreshHospitalsBtn.addEventListener('click', refreshHospitals);
    }
    
    // Search functionality
    const hospitalSearch = document.getElementById('hospitalSearch');
    if (hospitalSearch) {
        hospitalSearch.addEventListener('input', filterHospitals);
    }
}

// Initialize the map
function initializeMap() {
    // Default to Dhaka if user location not available
    const defaultCenter = [23.8103, 90.4125];
    
    // Create map
    map = L.map('hospitalMap').setView(defaultCenter, 7);
    
    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Add hospitals to map
    addHospitalsToMap();
    
    // Try to get user's location
    locateUser();
}

// Add hospitals to the map
function addHospitalsToMap() {
    // Clear existing markers
    hospitalMarkers.forEach(marker => map.removeLayer(marker));
    hospitalMarkers = [];
    
    // Add hospital markers
    eyeHospitals.forEach(hospital => {
        const marker = L.marker([hospital.lat, hospital.lng])
            .addTo(map)
            .bindPopup(`
                <div class="hospital-popup">
                    <h3>${hospital.name}</h3>
                    <p><i class="fas fa-map-marker-alt"></i> ${hospital.address}</p>
                    <p><i class="fas fa-phone"></i> ${hospital.phone}</p>
                    <button class="get-directions" data-lat="${hospital.lat}" data-lng="${hospital.lng}">
                        <i class="fas fa-route"></i> Get Directions
                    </button>
                </div>
            `);
        
        hospitalMarkers.push(marker);
        
        // Add event listener for directions button
        marker.on('popupopen', function() {
            const directionsBtn = document.querySelector('.get-directions');
            if (directionsBtn) {
                directionsBtn.addEventListener('click', function() {
                    getDirections(hospital.lat, hospital.lng);
                });
            }
        });
    });
    
    // Update hospital list
    updateHospitalList();
}

// Update the hospital list sidebar
function updateHospitalList() {
    const hospitalList = document.getElementById('hospitalList');
    if (!hospitalList) return;
    
    hospitalList.innerHTML = '';
    
    eyeHospitals.forEach(hospital => {
        const hospitalItem = document.createElement('div');
        hospitalItem.className = 'hospital-item';
        hospitalItem.innerHTML = `
            <h4>${hospital.name}</h4>
            <p><i class="fas fa-map-marker-alt"></i> ${hospital.address}</p>
            <p><i class="fas fa-phone"></i> ${hospital.phone}</p>
            <button class="view-on-map" data-lat="${hospital.lat}" data-lng="${hospital.lng}">
                <i class="fas fa-map-pin"></i> View on Map
            </button>
        `;
        
        hospitalList.appendChild(hospitalItem);
        
        // Add event listener for view on map button
        hospitalItem.querySelector('.view-on-map').addEventListener('click', function() {
            map.setView([hospital.lat, hospital.lng], 13);
            hospitalMarkers.forEach(marker => {
                if (marker.getLatLng().lat === hospital.lat && marker.getLatLng().lng === hospital.lng) {
                    marker.openPopup();
                }
            });
        });
    });
}

// Locate the user
function locateUser() {
    if (navigator.geolocation) {
        showMessage('Getting your location...', 'info');
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                
                // Remove existing user marker
                if (userMarker) {
                    map.removeLayer(userMarker);
                }
                
                // Add user marker
                userMarker = L.marker([userLocation.lat, userLocation.lng], {
                    icon: L.divIcon({
                        className: 'user-location-marker',
                        html: '<i class="fas fa-user-circle"></i>',
                        iconSize: [30, 30]
                    })
                })
                .addTo(map)
                .bindPopup('Your Current Location')
                .openPopup();
                
                // Center map on user
                map.setView([userLocation.lat, userLocation.lng], 10);
                
                // Calculate distances and sort hospitals
                calculateDistances();
                
                showMessage('Location found! Showing nearby hospitals.', 'success');
            },
            function(error) {
                console.error('Error getting location:', error);
                let errorMessage = 'Unable to retrieve your location.';
                
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location access denied. Please enable location permissions.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out.';
                        break;
                }
                
                showMessage(errorMessage, 'error');
                
                // Center on default location (Dhaka)
                map.setView([23.8103, 90.4125], 7);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    } else {
        showMessage('Geolocation is not supported by this browser.', 'error');
    }
}

// Calculate distances from user to hospitals
function calculateDistances() {
    if (!userLocation) return;
    
    eyeHospitals.forEach(hospital => {
        hospital.distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            hospital.lat, hospital.lng
        );
    });
    
    // Sort hospitals by distance
    eyeHospitals.sort((a, b) => a.distance - b.distance);
    
    // Update hospital list
    updateHospitalList();
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
}

// Get directions to a hospital
function getDirections(lat, lng) {
    if (!userLocation) {
        showMessage('Please enable location services to get directions.', 'error');
        return;
    }
    
    const url = `https://www.google.com/maps/dir/${userLocation.lat},${userLocation.lng}/${lat},${lng}`;
    window.open(url, '_blank');
    showMessage('Opening directions in Google Maps...', 'info');
}

// Filter hospitals based on search
function filterHospitals() {
    const searchTerm = document.getElementById('hospitalSearch').value.toLowerCase();
    
    hospitalMarkers.forEach(marker => {
        const popupContent = marker.getPopup().getContent();
        const hospitalName = popupContent.match(/<h3>(.*?)<\/h3>/)[1].toLowerCase();
        
        if (hospitalName.includes(searchTerm)) {
            map.addLayer(marker);
        } else {
            map.removeLayer(marker);
        }
    });
    
    // Update hospital list
    const hospitalItems = document.querySelectorAll('.hospital-item');
    hospitalItems.forEach(item => {
        const hospitalName = item.querySelector('h4').textContent.toLowerCase();
        
        if (hospitalName.includes(searchTerm)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

// Refresh hospitals (in a real app, this would fetch from an API)
function refreshHospitals() {
    showMessage('Refreshing hospital data...', 'info');
    
    // In a real implementation, you would fetch updated hospital data here
    setTimeout(() => {
        addHospitalsToMap();
        showMessage('Hospital data refreshed!', 'success');
    }, 1000);
}

// Drag and Drop Functions
function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        fileInput.files = files;
        handleFileSelect();
    }
}

function handleFileSelect() {
    const file = fileInput.files[0];
    console.log('File selected:', file);
    
    if (file) {
        // Validate file type
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/bmp'];
        if (!validTypes.includes(file.type)) {
            showMessage('Please select a valid image file (PNG, JPG, JPEG, BMP)', 'error');
            return;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            showMessage('File size must be less than 10MB', 'error');
            return;
        }

        // Preview image
        const reader = new FileReader();
        reader.onload = function(e) {
            imagePreview.src = e.target.result;
            imagePreview.style.display = 'block';
            previewOverlay.style.display = 'flex';
            analyzeBtn.disabled = false;
            
            // Show preview container
            const previewContainer = imagePreview.parentElement;
            previewContainer.style.display = 'block';
        };
        
        reader.onerror = function(error) {
            console.error('Error reading file:', error);
            showMessage('Error reading image file.', 'error');
        };
        
        reader.readAsDataURL(file);
    }
}

// Updated clearImage function
function clearImage() {
    console.log('Clearing image...');
    
    if (fileInput) fileInput.value = '';
    if (imagePreview) {
        imagePreview.style.display = 'none';
        imagePreview.src = '';
    }
    if (previewOverlay) previewOverlay.style.display = 'flex';
    if (analyzeBtn) {
        analyzeBtn.disabled = true;
    }
    
    clearResults();
    showMessage('Image cleared', 'info');
}

async function analyzeImage() {
    const file = fileInput.files[0];
    if (!file) {
        showMessage('Please select an image first', 'error');
        return;
    }

    // Show loading animation
    if (loading) loading.style.display = 'block';
    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
    }

    try {
        const formData = new FormData();
        formData.append('file', file);

        showMessage('Analyzing image with AI models...', 'info');

        // Use your actual prediction endpoint
        const response = await fetch('/predict', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        console.log('Analysis response:', data);

        if (data.error) {
            showMessage('Analysis failed: ' + data.error, 'error');
        } else {
            displayResults(data);
            showMessage('Analysis completed successfully!', 'success');
            
            // Auto-save report and reload reports list
            setTimeout(() => {
                saveReport(data);
                loadReports();
            }, 1000);
            
            // Scroll to results
            document.querySelector('.results-section').scrollIntoView({
                behavior: 'smooth'
            });
        }
    } catch (error) {
        console.error('Analysis error:', error);
        showMessage('Network error: ' + error.message, 'error');
    } finally {
        if (loading) loading.style.display = 'none';
        if (analyzeBtn) {
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Image';
        }
    }
}

// Updated displayResults function for your Flask response format
function displayResults(data) {
    if (!data) {
        showMessage('No analysis results received', 'error');
        return;
    }

    if (noResults) noResults.style.display = 'none';
    if (resultsContainer) {
        resultsContainer.style.display = 'block';
        resultsContainer.innerHTML = '';

        // Create results HTML based on your Flask response format
        const resultsHTML = `
            <div class="result-card primary-result">
                <div class="result-header">
                    <h3>Primary Diagnosis</h3>
                    <span class="confidence-badge" style="background: ${getConfidenceColor(data.confidence)}">
                        ${data.confidence}% Confidence
                    </span>
                </div>
                <div class="result-content">
                    <div class="diagnosis">
                        <h4>${formatDiseaseName(data.prediction)}</h4>
                        <p>AI model detected this condition</p>
                    </div>
                </div>
            </div>

            <div class="result-card detailed-results">
                <div class="result-header">
                    <h3>Detailed Analysis</h3>
                </div>
                <div class="confidence-bars">
                    ${Object.entries(data.all_predictions || {}).map(([disease, confidence]) => `
                        <div class="confidence-item">
                            <div class="disease-name">${formatDiseaseName(disease)}</div>
                            <div class="confidence-bar">
                                <div class="confidence-fill" style="width: ${confidence}%; background: ${getConfidenceColor(confidence)}"></div>
                            </div>
                            <div class="confidence-value">${confidence}%</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="result-card recommendations">
                <div class="result-header">
                    <h3>Recommendations</h3>
                </div>
                <div class="recommendation-content">
                    <div class="recommendation-item">
                        <i class="fas fa-user-md"></i>
                        <div>
                            <h4>Consult a Specialist</h4>
                            <p>Schedule an appointment with an ophthalmologist for professional evaluation</p>
                            <button class="find-hospital-btn" onclick="document.getElementById('mapModal').style.display='block';">
                                <i class="fas fa-map-marker-alt"></i> Find Nearby Hospitals
                            </button>
                        </div>
                    </div>
                    <div class="recommendation-item">
                        <i class="fas fa-calendar-check"></i>
                        <div>
                            <h4>Regular Checkups</h4>
                            <p>Maintain regular eye examinations for ongoing monitoring</p>
                        </div>
                    </div>
                    <div class="recommendation-item">
                        <i class="fas fa-info-circle"></i>
                        <div>
                            <h4>Educational Resources</h4>
                            <p>Learn more about ${formatDiseaseName(data.prediction)} and preventive measures</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        resultsContainer.innerHTML = resultsHTML;
        
        // Add event listener for the find hospital button
        setTimeout(() => {
            const findHospitalBtn = document.querySelector('.find-hospital-btn');
            if (findHospitalBtn) {
                findHospitalBtn.addEventListener('click', function() {
                    if (!map) {
                        initializeMap();
                    }
                });
            }
        }, 100);
    }
}

function clearResults() {
    if (resultsContainer) {
        resultsContainer.innerHTML = '';
        resultsContainer.style.display = 'none';
    }
    if (noResults) noResults.style.display = 'block';
}

// Reports Functions
async function loadReports() {
    const reportsList = document.getElementById('reportsList');
    const noReports = document.getElementById('noReports');
    
    if (!reportsList) return;
    
    showMessage('Loading your reports...', 'info');
    
    try {
        const response = await fetch('/api/reports');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            displayReports(data.reports, reportsList, noReports);
        } else {
            showMessage(data.message || 'Failed to load reports', 'error');
            if (noReports) noReports.style.display = 'block';
        }
        
    } catch (error) {
        console.error('Error loading reports:', error);
        showMessage('Failed to load reports. Please try again.', 'error');
        if (noReports) noReports.style.display = 'block';
    }
}

function getSampleReports() {
    return [
        {
            id: 1,
            date: '2024-05-15',
            condition: 'Normal',
            confidence: '98%',
            image: 'retina_1.jpg',
            prediction: 'normal',
            all_predictions: {
                'normal': 98,
                'cataract': 1,
                'glaucoma': 1,
                'diabetic_retinopathy': 0
            }
        },
        {
            id: 2,
            date: '2024-05-10',
            condition: 'Early Cataract',
            confidence: '87%',
            image: 'retina_2.jpg',
            prediction: 'cataract',
            all_predictions: {
                'cataract': 87,
                'normal': 10,
                'glaucoma': 2,
                'diabetic_retinopathy': 1
            }
        },
        {
            id: 3,
            date: '2024-05-01',
            condition: 'Normal',
            confidence: '96%',
            image: 'retina_3.jpg',
            prediction: 'normal',
            all_predictions: {
                'normal': 96,
                'cataract': 2,
                'glaucoma': 1,
                'diabetic_retinopathy': 1
            }
        }
    ];
}

function displayReports(reports, reportsList, noReports) {
    if (!reportsList) return;
    
    const hasReports = reports && reports.length > 0;
    
    if (hasReports) {
        // Hide "no reports" message
        if (noReports) noReports.style.display = 'none';
        
        // Clear existing reports
        reportsList.innerHTML = '';
        
        // Add reports to the grid
        reports.forEach(report => {
            const reportCard = createReportCard(report);
            reportsList.appendChild(reportCard);
        });
        
        showMessage(`Loaded ${reports.length} reports`, 'success');
    } else {
        // Show "no reports" message
        if (noReports) noReports.style.display = 'block';
        reportsList.innerHTML = '';
        showMessage('No reports found', 'info');
    }
}

function createReportCard(report) {
    const card = document.createElement('div');
    card.className = 'report-card';
    card.innerHTML = `
        <div class="report-header">
            <h3>Analysis Report</h3>
            <span class="report-date">${report.date}</span>
        </div>
        <div class="report-image">
            <img src="/api/placeholder/200/150" alt="Eye scan" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDIwMCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMTUwIiBmaWxsPSIjZjhmOWZhIi8+CjxjaXJjbGUgY3g9IjEwMCIgY3k9IjYwIiByPSIyMCIgZmlsbD0iIzM0OThkYiIvPgo8cGF0aCBkPSJNNjAgMTEwIEwxNDAgMTEwIiBzdHJva2U9IiMzNDk4ZGIiIHN0cm9rZS13aWR0aD0iMiIvPgo8L3N2Zz4K'">
        </div>
        <div class="report-details">
            <div class="condition-info">
                <span class="condition-label">Condition:</span>
                <span class="condition-value ${report.condition !== 'Normal' ? 'warning' : ''}">${report.condition}</span>
            </div>
            <div class="confidence-info">
                <span class="confidence-label">Confidence:</span>
                <span class="confidence-value">${report.confidence}</span>
            </div>
        </div>
        <div class="report-actions">
            <button class="btn btn-outline btn-small view-report-btn" data-report-id="${report.id}">
                <i class="fas fa-eye"></i> View Details
            </button>
            <button class="btn btn-primary btn-small download-report-btn" data-report-id="${report.id}">
                <i class="fas fa-download"></i> Download
            </button>
        </div>
    `;
    return card;
}

async function viewReport(reportId) {
    console.log('viewReport called', reportId);
    const modal = document.getElementById('reportModal');
    const body = document.getElementById('reportModalBody');
    
    if (modal && body) {
        modal.style.display = 'flex';
        body.innerHTML = `
            <div class="loading" style="text-align: center; padding: 20px;">
                <div class="spinner"></div>
                <p>Loading report details...</p>
            </div>
        `;
    }

    try {
        const response = await fetch(`/api/reports/${reportId}`);
        console.log('fetch response status:', response.status);

        // Handle common HTTP statuses explicitly
        if (response.status === 401) {
            const txt = await response.text().catch(() => 'Not authenticated');
            const msg = txt || 'Not authenticated';
            if (body) body.innerHTML = `<p class="error">${msg}. Redirecting to login...</p>`;
            showMessage('Not authenticated. Please login.', 'error');
            setTimeout(() => window.location.href = '/login', 1200);
            return;
        }

        if (response.status === 404) {
            const txt = await response.text().catch(() => 'Report not found');
            if (body) body.innerHTML = `<p class="error">${txt}</p>`;
            showMessage('Report not found', 'error');
            return;
        }

        // Try to parse JSON, fall back to raw text for diagnostics
        let data;
        try {
            data = await response.json();
        } catch (parseErr) {
            const text = await response.text().catch(() => '');
            if (body) body.innerHTML = `<pre class="error">Unexpected response:\n${text}</pre>`;
            showMessage('Unexpected server response', 'error');
            console.error('Failed to parse JSON from /api/reports:', parseErr, text);
            return;
        }

        if (!data.success) {
            const diag = `\n<div style="padding:16px; background:#fff6f6; border-radius:8px; border:1px solid #f5c6cb;">\n  <h4 style=\"margin-top:0;color:#e74c3c;\">Failed to load report</h4>\n  <p>${data.message || 'No message provided by server'}</p>\n  <details style=\"margin-top:8px;\"><summary>Server response (raw)</summary><pre style=\"white-space:pre-wrap;max-height:200px;overflow:auto;\">${JSON.stringify(data, null, 2)}</pre></details>\n</div>\n`;
            if (body) body.innerHTML = diag;
            console.error('Server returned failure for /api/reports/:', data);
            showMessage(data.message || 'Failed to load report', 'error');
            return;
        }

        const report = data.report;
        const predictions = report.all_predictions || {};
        const sorted = Object.entries(predictions).sort((a, b) => b[1] - a[1]);
        
        let predsHtml = '';
        if (sorted.length > 0) {
            predsHtml = `
                <h4>All Predictions</h4>
                <table class="predictions-table">
                    <thead><tr><th>Condition</th><th>Confidence</th></tr></thead>
                    <tbody>
                        ${sorted.map(([name, val]) => `
                            <tr>
                                <td>${formatDiseaseName(name)}</td>
                                <td>${val}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }

        const html = `
            <div class="report-modal-content">
                <h3>Report #${report.id}</h3>
                <div class="report-summary">
                    <p><strong>Primary Diagnosis:</strong> ${formatDiseaseName(report.prediction)}</p>
                    <p><strong>Confidence:</strong> ${report.confidence}%</p>
                    <p><strong>Date:</strong> ${report.created_at}</p>
                </div>
                
                <div class="report-image-preview" style="text-align: center; margin: 20px 0;">
                    <img src="${report.image_url || ''}" 
                         alt="report-image" 
                         style="max-width: 100%; max-height: 300px; border-radius: 8px; border: 1px solid #ddd;">
                </div>
                
                ${predsHtml}
                
                <div class="modal-actions" style="text-align: right; margin-top: 20px;">
                    <button class="btn btn-outline" onclick="document.getElementById('reportModal').style.display='none'">
                        Close
                    </button>
                    <button class="btn btn-primary" onclick="downloadReport(${report.id})">
                        <i class="fas fa-download"></i> Download Full Report
                    </button>
                </div>
            </div>
        `;

        if (body) body.innerHTML = html;
        showMessage('Report details loaded', 'success');
    } catch (err) {
        console.error('Error loading report:', err);
        
        const errorHtml = `
            <div style="text-align: center; padding: 40px;">
                <i class="fas fa-exclamation-circle" style="font-size: 48px; color: #e74c3c; margin-bottom: 20px;"></i>
                <h3>Error Loading Report</h3>
                <p>${err.message || 'Failed to load report details'}</p>
                <button class="btn btn-outline" onclick="document.getElementById('reportModal').style.display='none'">
                    Close
                </button>
            </div>
        `;
        
        if (body) body.innerHTML = errorHtml;
        showMessage('Failed to load report details', 'error');
    }
}

// Close modal when clicking outside content
(function setupModalClose() {
    const modal = document.getElementById('reportModal');
    if (!modal) return;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    // Keyboard close on ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'flex') {
            modal.style.display = 'none';
        }
    });

    // Delegated click handler for view/download buttons
    document.addEventListener('click', (e) => {
        const viewBtn = e.target.closest('.view-report-btn');
        if (viewBtn) {
            const id = viewBtn.dataset.reportId;
            if (id) viewReport(Number(id));
            return;
        }
        const dlBtn = e.target.closest('.download-report-btn');
        if (dlBtn) {
            const id = dlBtn.dataset.reportId;
            if (id) downloadReport(Number(id));
            return;
        }
    });
})();

async function downloadReport(reportId) {
    console.log('downloadReport called', reportId);
    showMessage('Preparing download...', 'info');

    try {
        const res = await fetch(`/api/reports/${reportId}/download`);
        console.log('download response status:', res.status);

        if (!res.ok) {
            // Try to read JSON or text for a helpful message
            let msg = 'Download failed';
            try {
                const data = await res.json();
                msg = data.message || msg;
            } catch (e) {
                try { msg = await res.text(); } catch (e2) { /* ignore */ }
            }
            showMessage(msg || 'Download failed', 'error');
            console.error('Download failed:', msg);
            return;
        }

        // Ensure server responded with a ZIP
        const contentType = res.headers.get('Content-Type') || '';
        if (!contentType.includes('zip') && !contentType.includes('application/octet-stream')) {
            const text = await res.text().catch(() => '');
            showMessage('Unexpected download response from server', 'error');
            console.error('Unexpected download content-type:', contentType, text);
            return;
        }

        const blob = await res.blob();
        if (!blob || blob.size === 0) {
            showMessage('Downloaded file is empty', 'error');
            console.error('Empty download blob for report', reportId);
            return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `eyesight_report_${reportId}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        showMessage('Report downloaded successfully', 'success');
    } catch (err) {
        console.error('Error in downloadReport:', err);
        showMessage('Download failed', 'error');
    }
}

function saveReport(analysisData) {
    // In a real application, this would send data to your backend
    console.log('Saving report:', analysisData);
    showMessage('Report saved to your history', 'success');
    
    // Reload reports to include the new one
    setTimeout(loadReports, 500);
}

function showMessage(message, type) {
    if (!messageContainer) {
        console.log('Message:', type, message);
        return;
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <i class="fas fa-${getMessageIcon(type)}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;

    messageContainer.appendChild(messageDiv);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (messageDiv.parentElement) {
            messageDiv.remove();
        }
    }, 5000);
}

// Helper functions
function getConfidenceColor(confidence) {
    if (confidence >= 80) return '#e74c3c';
    if (confidence >= 60) return '#f39c12';
    if (confidence >= 40) return '#f1c40f';
    return '#3498db';
}

function getMessageIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function formatDiseaseName(disease) {
    const names = {
        'cataract': 'Cataract',
        'diabetic_retinopathy': 'Diabetic Retinopathy',
        'glaucoma': 'Glaucoma',
        'normal': 'Normal',
        'unknown': 'Unknown'
    };
    return names[disease] || disease;
}

// VOICE NAVIGATION SYSTEM
let voiceRecognition = null;
let isVoiceListening = false;

function initVoiceNavigation() {
    console.log('Initializing voice navigation...');
    
    const voiceToggle = document.getElementById('voiceToggle');
    const voiceIndicator = document.getElementById('voiceIndicator');
    
    if (!voiceToggle) return;
    
    voiceToggle.addEventListener('click', toggleVoiceControl);
    
    // Check if browser supports speech recognition
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        voiceToggle.disabled = true;
        voiceToggle.innerHTML = '<i class="fas fa-microphone-slash"></i> Voice Not Supported';
        voiceToggle.title = 'Your browser does not support voice recognition';
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    voiceRecognition = new SpeechRecognition();
    
    voiceRecognition.continuous = true;
    voiceRecognition.interimResults = false;
    voiceRecognition.lang = 'en-US';
    
    voiceRecognition.onresult = handleVoiceResult;
    voiceRecognition.onerror = handleVoiceError;
    voiceRecognition.onend = handleVoiceEnd;
}

function toggleVoiceControl() {
    const voiceToggle = document.getElementById('voiceToggle');
    const voiceIndicator = document.getElementById('voiceIndicator');
    
    if (!voiceRecognition) {
        showMessage('Voice recognition not available in your browser', 'error');
        return;
    }
    
    if (!isVoiceListening) {
        // Start listening
        try {
            voiceRecognition.start();
            isVoiceListening = true;
            voiceToggle.classList.add('listening');
            voiceToggle.innerHTML = '<i class="fas fa-microphone"></i> Listening...';
            voiceIndicator.style.display = 'flex';
            
            showMessage('Voice control activated. Say "help" for commands.', 'success');
        } catch (error) {
            console.error('Voice recognition error:', error);
            showMessage('Error starting voice recognition', 'error');
        }
    } else {
        // Stop listening
        voiceRecognition.stop();
        isVoiceListening = false;
        voiceToggle.classList.remove('listening');
        voiceToggle.innerHTML = '<i class="fas fa-microphone"></i> Voice Control';
        voiceIndicator.style.display = 'none';
        
        showMessage('Voice control deactivated', 'info');
    }
}

function handleVoiceResult(event) {
    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
    console.log('Voice command:', transcript);
    
    // Process commands
    processVoiceCommand(transcript);
}

function processVoiceCommand(command) {
    const commands = {
        'upload': () => document.getElementById('fileInput').click(),
        'upload image': () => document.getElementById('fileInput').click(),
        'analyze': () => analyzeImage(),
        'analyze image': () => analyzeImage(),
        'clear': () => clearImage(),
        'clear image': () => clearImage(),
        'reports': () => window.location.hash = '#reports',
        'show reports': () => window.location.hash = '#reports',
        'dashboard': () => window.location.href = '/dashboard',
        'profile': () => window.location.href = '/profile',
        'hospitals': () => document.getElementById('mapModal').style.display = 'block',
        'find hospitals': () => document.getElementById('mapModal').style.display = 'block',
        'help': () => showVoiceHelp(),
        'stop': () => toggleVoiceControl(),
        'stop listening': () => toggleVoiceControl(),
        'what can i say': () => showVoiceHelp()
    };
    
    // Find matching command
    for (const [cmd, action] of Object.entries(commands)) {
        if (command.includes(cmd)) {
            showMessage(`Voice command: ${cmd}`, 'success');
            action();
            return;
        }
    }
    
    // If no exact match, show suggestions
    showMessage(`Command not recognized: "${command}"`, 'warning');
}

function handleVoiceError(event) {
    console.error('Voice recognition error:', event.error);
    
    if (event.error === 'not-allowed') {
        showMessage('Please allow microphone access for voice control', 'error');
    } else if (event.error === 'network') {
        showMessage('Network error in voice recognition', 'error');
    }
    
    // Reset voice state
    isVoiceListening = false;
    const voiceToggle = document.getElementById('voiceToggle');
    const voiceIndicator = document.getElementById('voiceIndicator');
    
    if (voiceToggle) {
        voiceToggle.classList.remove('listening');
        voiceToggle.innerHTML = '<i class="fas fa-microphone"></i> Voice Control';
    }
    
    if (voiceIndicator) {
        voiceIndicator.style.display = 'none';
    }
}

function handleVoiceEnd() {
    // Auto-restart if we're supposed to be listening
    if (isVoiceListening && voiceRecognition) {
        try {
            voiceRecognition.start();
        } catch (error) {
            console.error('Failed to restart voice recognition:', error);
            isVoiceListening = false;
            
            const voiceToggle = document.getElementById('voiceToggle');
            const voiceIndicator = document.getElementById('voiceIndicator');
            
            if (voiceToggle) {
                voiceToggle.classList.remove('listening');
                voiceToggle.innerHTML = '<i class="fas fa-microphone"></i> Voice Control';
            }
            
            if (voiceIndicator) {
                voiceIndicator.style.display = 'none';
            }
        }
    }
}

function showVoiceHelp() {
    const modal = document.getElementById('voiceHelpModal');
    
    if (!modal) {
        // Create modal if it doesn't exist
        createVoiceHelpModal();
    } else {
        modal.innerHTML = `
            <div class="voice-help-content">
                <h3><i class="fas fa-microphone"></i> Voice Commands</h3>
                <ul>
                    <li><i class="fas fa-upload"></i> <strong>"Upload"</strong> or <strong>"Upload image"</strong> - Open file upload</li>
                    <li><i class="fas fa-search"></i> <strong>"Analyze"</strong> - Start image analysis</li>
                    <li><i class="fas fa-times"></i> <strong>"Clear"</strong> - Clear current image</li>
                    <li><i class="fas fa-file-medical-alt"></i> <strong>"Reports"</strong> - Go to reports section</li>
                    <li><i class="fas fa-tachometer-alt"></i> <strong>"Dashboard"</strong> - Go to dashboard</li>
                    <li><i class="fas fa-map-marker-alt"></i> <strong>"Hospitals"</strong> - Find nearby hospitals</li>
                    <li><i class="fas fa-question-circle"></i> <strong>"Help"</strong> - Show this help</li>
                    <li><i class="fas fa-stop"></i> <strong>"Stop"</strong> - Stop voice control</li>
                </ul>
                <div class="voice-help-footer">
                    <button class="btn btn-primary" onclick="closeVoiceHelp()">
                        Close
                    </button>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
        // Add overlay
        const overlay = document.createElement('div');
        overlay.id = 'voiceHelpOverlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.5);
            z-index: 1000;
        `;
        overlay.onclick = closeVoiceHelp;
        document.body.appendChild(overlay);
    }
}

function createVoiceHelpModal() {
    const modal = document.createElement('div');
    modal.id = 'voiceHelpModal';
    modal.className = 'modal';
    modal.style.cssText = `
        display: none;
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 30px;
        border-radius: 12px;
        box-shadow: var(--shadow-xl);
        z-index: 1001;
        max-width: 500px;
        width: 90%;
    `;
    
    document.body.appendChild(modal);
    showVoiceHelp();
}

function closeVoiceHelp() {
    const modal = document.getElementById('voiceHelpModal');
    const overlay = document.getElementById('voiceHelpOverlay');
    
    if (modal) modal.style.display = 'none';
    if (overlay) overlay.remove();
}

// Initialize voice on page load
document.addEventListener('DOMContentLoaded', function() {
    // Add a small delay to ensure DOM is fully loaded
    setTimeout(() => {
        initVoiceNavigation();
    }, 500);
    
    // Keyboard shortcut for voice control (Ctrl+Shift+V)
    document.addEventListener('keydown', function(event) {
        if (event.ctrlKey && event.shiftKey && event.key === 'V') {
            event.preventDefault();
            toggleVoiceControl();
        }
    });
});

// Make functions available globally
window.showVoiceHelp = showVoiceHelp;
window.closeVoiceHelp = closeVoiceHelp;

// Make functions globally available
window.analyzeImage = analyzeImage;
window.clearImage = clearImage;
window.loadReports = loadReports;
window.viewReport = viewReport;
window.downloadReport = downloadReport;
window.locateUser = locateUser;
window.refreshHospitals = refreshHospitals;
window.filterHospitals = filterHospitals;
window.getDirections = getDirections;