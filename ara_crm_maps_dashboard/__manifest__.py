{
    'name': 'ARA CRM Maps Dashboard',
    'version': '18.0.1.0.0',
    'category': 'crm',
    'summary': 'Interactive map visualization for CRM Leads & Contacts based on geographic location',
    'description': """
ARA CRM Maps Dashboard is an innovative module that brings geographic visualization of your CRM and contact data into a single interactive map directly within Odoo backend.

✨ **Key Features:**
- 🗺️ **Real-time Interactive Map** – Display all leads, opportunities, and contacts based on their addresses directly on a Leaflet map.
- 📍 **Dynamic Markers** – Each lead/contact is represented as a color-coded marker based on status (e.g., new, won, lost).
- 🔍 **Spatial Filtering & Search** – Filter data by region, sales area, or specific radius boundaries.
- 📊 **Instant Dashboard** – Click any marker to view complete lead details (name, company, email, salesperson, opportunity value).
- 🧭 **Full Integration** – Works seamlessly with Odoo 18 `crm`, `contacts`, and `base` modules.

🚀 **Business Benefits:**
- Optimize sales visit routes by mapping prospect locations.
- Identify customer concentration areas per region.
- Create data-driven marketing strategies based on geographic insights.
- Save time on data analysis with intuitive visualization.

⚙️ **Technology Stack:**
- Leaflet.js (OpenStreetMap) – free, fast, no API key required.
- Fully integrated with `res.partner` and `crm.lead` models.

📌 **Requirements:**
- Odoo 18 (Community or Enterprise)
- Modules: `base`, `crm`, `contacts`, `web`

💡 *Perfect for sales teams, marketing managers, and businesses looking to leverage location as a competitive advantage.*

**Developed by ARA SOFT – Innovative Odoo solutions for modern businesses.**
""",
    'author': 'ARA SOFT',
    'depends': ['base', 'crm', 'contacts', 'web'],
    "data": [
        "views/crm_lead_views.xml",
        "views/menus.xml",
    ],
    'assets': {
        'web.assets_backend': [
            'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
            'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
            'ara_crm_maps_dashboard/static/src/js/action.js',
            'ara_crm_maps_dashboard/static/src/js/crm_lead_map_dashboard.js',
        ],
    },
    'installable': True,
    'application': False,
    'auto_install': False,
    'price' : 70.25,
    'currency' : 'USD',
    'images': ['static/description/banner.gif'],
}