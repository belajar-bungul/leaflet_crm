from odoo import http
from odoo.http import request
import json
import logging

_logger = logging.getLogger(__name__)


class CrmControllerMaps(http.Controller):

    @http.route('/ara_crm_maps_dashboard/data', type='http', auth='public', methods=['GET'], csrf=False)
    def get_crm_map_data(self):
        try:
            # Ambil SEMUA leads (jangan filter koordinat dulu biar semua data masuk)
            crm = request.env['crm.lead'].sudo().search([])
            
            print(f"=== CRM MAPS DEBUG ===")
            print(f"Total CRM leads found: {len(crm)}")
            
            data = []
            for lead in crm:
                # Cek berbagai kemungkinan field latitude/longitude
                lat = None
                lon = None
                
                # Coba cari field latitude yang tersedia
                if hasattr(lead, 'ara_project_latitude') and lead.ara_project_latitude:
                    lat = lead.ara_project_latitude
                elif hasattr(lead, 'ara_latitude') and lead.ara_latitude:
                    lat = lead.ara_latitude
                elif hasattr(lead, 'partner_latitude') and lead.partner_latitude:
                    lat = lead.partner_latitude
                elif hasattr(lead, 'latitude') and lead.latitude:
                    lat = lead.latitude
                
                # Coba cari field longitude yang tersedia
                if hasattr(lead, 'ara_project_longitude') and lead.ara_project_longitude:
                    lon = lead.ara_project_longitude
                elif hasattr(lead, 'ara_longitude') and lead.ara_longitude:
                    lon = lead.ara_longitude
                elif hasattr(lead, 'partner_longitude') and lead.partner_longitude:
                    lon = lead.partner_longitude
                elif hasattr(lead, 'longitude') and lead.longitude:
                    lon = lead.longitude
                
                # Tentukan status berdasarkan Odoo standard
                # Lost: active = False DAN probability = 0
                # Won: probability = 100
                # Open: selain itu
                if lead.active is False and lead.probability == 0:
                    status = 'lost'
                elif lead.probability == 100:
                    status = 'won'
                else:
                    status = 'open'
                
                data.append({
                    'id': lead.id,
                    'name': lead.name or '',
                    'latitude': float(lat) if lat else None,
                    'longitude': float(lon) if lon else None,
                    'partner_name': lead.partner_id.name if lead.partner_id else (lead.partner_name or ''),
                    'contact_name': lead.contact_name or '',
                    'mobile': lead.mobile or '',
                    'function': lead.function or '',
                    'salesperson': lead.user_id.name if lead.user_id else '',
                    'probability': lead.probability or 0,
                    'active': lead.active,
                    'stage': lead.stage_id.name if lead.stage_id else '',
                    'status': status,  # 'won', 'lost', atau 'open'
                })
            
            # Debug logging
            leads_with_coords = len([l for l in data if l['latitude'] and l['longitude']])
            stages = list(set([l['stage'] for l in data if l['stage']]))
            salespersons = list(set([l['salesperson'] for l in data if l['salesperson']]))
            
            _logger.info(f"Total leads: {len(data)}")
            _logger.info(f"Leads with coordinates: {leads_with_coords}")
            _logger.info(f"Stages found: {stages}")
            _logger.info(f"Salespersons found: {salespersons}")
            _logger.info(f"Status counts - Won: {len([l for l in data if l['status'] == 'won'])}, Lost: {len([l for l in data if l['status'] == 'lost'])}, Open: {len([l for l in data if l['status'] == 'open'])}")
            
            return request.make_response(
                json.dumps(data),
                headers=[('Content-Type', 'application/json')]
            )
        except Exception as e:
            _logger.error(f"Error loading CRM data: {str(e)}", exc_info=True)
            return request.make_response(
                json.dumps({'error': str(e), 'data': []}),
                headers=[('Content-Type', 'application/json')]
            )