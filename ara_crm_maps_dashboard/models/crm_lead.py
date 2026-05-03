from odoo import models, fields, api
from odoo.exceptions import ValidationError
import urllib.parse
import re


class CrmLead(models.Model):
    _inherit = "crm.lead"

    ara_latitude = fields.Float(
        string="Latitude",
        digits=(10, 7),
        store=True,
        readonly=False
    )
    ara_longitude = fields.Float(
        string="Longitude",
        digits=(10, 7),
        store=True,
        readonly=False
    )
    ara_google_maps_link = fields.Char(
        string="Google Maps Link",
        compute="_compute_google_maps_link",
        store=True
    )
    ara_temp_maps_url = fields.Char(
        string="Google Maps URL",
        help="Paste URL from Google Maps that contains @lat,lng"
    )

    @api.depends('ara_latitude', 'ara_longitude')
    def _compute_google_maps_link(self):
        for record in self:
            if record.ara_latitude and record.ara_longitude:
                record.ara_google_maps_link = f"https://www.google.com/maps/@{record.ara_latitude},{record.ara_longitude},15z"
            else:
                record.ara_google_maps_link = False

    @api.onchange('ara_temp_maps_url')
    def _onchange_temp_maps_url(self):
        """Auto extract coordinates when URL is pasted"""
        if self.ara_temp_maps_url:
            coords = self._extract_coordinates_from_url(
                self.ara_temp_maps_url)
            if coords:
                self.ara_latitude = coords['lat']
                self.ara_longitude = coords['lng']
                return {
                    'warning': {
                        'title': '✅ Success!',
                        'message': f'Coordinates extracted!\nLatitude: {coords["lat"]}\nLongitude: {coords["lng"]}',
                        'type': 'success'
                    }
                }
            else:
                # Clear invalid coordinates
                self.ara_latitude = False
                self.ara_longitude = False
                return {
                    'warning': {
                        'title': '❌ Cannot Extract Coordinates',
                        'message': (
                            "The URL you pasted doesn't contain coordinates.\n\n"
                            "📋 HOW TO GET THE CORRECT URL:\n"
                            "1. After searching, CLICK on the location pin on Google Maps\n"
                            "2. Click 'SHARE' or 'BAGIKAN' button\n"
                            "3. Click 'Embed map' or 'SEMATKAN PETA'\n"
                            "4. Copy the URL from the 'LINK' tab\n\n"
                            "✅ Correct URL example:\n"
                            "https://www.google.com/maps/@-6.1879961,106.7824432,15z"
                        )
                    }
                }

    def _extract_coordinates_from_url(self, url):
        """Extract coordinates from various Google Maps URL formats"""
        if not url:
            return None

        # Pattern 1: @lat,lng (most common)
        coord_pattern = r'@(-?\d+\.\d+),(-?\d+\.\d+)'
        match = re.search(coord_pattern, url)
        if match:
            return {'lat': float(match.group(1)), 'lng': float(match.group(2))}

        # Pattern 2: /@lat,lng (alternative format)
        coord_pattern2 = r'/(?:@|!3d)(-?\d+\.\d+)!4d(-?\d+\.\d+)'
        match = re.search(coord_pattern2, url)
        if match:
            return {'lat': float(match.group(1)), 'lng': float(match.group(2))}

        # Pattern 3: q=lat,lng
        coord_pattern3 = r'[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)'
        match = re.search(coord_pattern3, url)
        if match:
            return {'lat': float(match.group(1)), 'lng': float(match.group(2))}

        return None

    def action_open_google_maps(self):
        """Open Google Maps with search query"""
        self.ensure_one()

        # Build address
        address_parts = []
        if self.partner_name:
            address_parts.append(self.partner_name)
        if self.street:
            address_parts.append(self.street)
        if self.street2:
            address_parts.append(self.street2)
        if self.city:
            address_parts.append(self.city)
        if self.state_id:
            address_parts.append(self.state_id.name)
        if self.zip:
            address_parts.append(self.zip)
        if self.country_id:
            address_parts.append(self.country_id.name)

        if not address_parts:
            raise ValidationError(
                "Please fill in Partner Name or Address first.")

        # Create search URL
        full_address = ", ".join(address_parts)
        encoded_address = urllib.parse.quote(full_address)
        maps_url = f"https://www.google.com/maps/search/{encoded_address}"

        # Clear temp URL for new paste
        self.ara_temp_maps_url = False

        # Show instruction notification
        return {
            'type': 'ir.actions.act_url',
            'url': maps_url,
            'target': 'new',
        }

    def action_show_instructions(self):
        """Show detailed instructions"""
        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': '📖 How to Get Coordinates from Google Maps',
                'message': (
                    "1️⃣ Click 'Search on Google Maps' button\n"
                    "2️⃣ In Google Maps, CLICK on the red location pin\n"
                    "3️⃣ Click 'SHARE' button\n"
                    "4️⃣ Click 'Embed map' tab\n"
                    "5️⃣ Copy the URL from 'LINK' section\n"
                    "6️⃣ Paste URL in 'Google Maps URL' field\n\n"
                    "✨ Coordinates will fill automatically!"
                ),
                'type': 'info',
                'sticky': False,
            }
        }
