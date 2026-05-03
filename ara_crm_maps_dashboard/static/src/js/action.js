/** @odoo-module **/

import { registry } from "@web/core/registry"
import { CrmLeadMapDashboard } from "./crm_lead_map_dashboard"

// Gunakan nama yang unik untuk action
registry
    .category("actions")
    .add("ara_crm_maps_dashboard.CrmLeadMapDashboard", CrmLeadMapDashboard)
