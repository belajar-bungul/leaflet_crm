/** @odoo-module **/

import {
    Component,
    onWillStart,
    onMounted,
    onWillUnmount,
    xml,
    useState,
} from "@odoo/owl"
import { registry } from "@web/core/registry"
import { useService } from "@web/core/utils/hooks"

export class CrmLeadMapDashboard extends Component {
    static template = xml`
        <div class="o_crm_lead_map_dashboard" style="height: 100vh; width: 100%; overflow: hidden; margin: 0; padding: 0;">
            <div t-if="state.loading" class="o_loading" style="display: flex; justify-content: center; align-items: center; height: 100vh;">
                <div style="text-align: center;">
                    <i class="fa fa-spinner fa-spin fa-3x"/>
                    <p style="margin-top: 10px;">Loading CRM Lead data...</p>
                </div>
            </div>
            <div t-else="" style="height: 100%; width: 100%; position: relative;">
                <!-- Filter Panel -->
                <div style="position: absolute; top: 80px; left: 15px; z-index: 1000; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); min-width: 320px; max-height: calc(100vh - 40px); overflow-y: auto;">
                    <div id="filter-header" style="padding: 12px 15px; background: #f8f9fa; border-radius: 8px 8px 0 0; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                        <strong><i class="fa fa-sliders-h"></i> Filter &amp; Search</strong>
                        <i id="filter-icon" class="fa fa-chevron-down"></i>
                    </div>
                    
                    <div id="filter-content" style="padding: 15px; display: none;">
                        <!-- Search by Name dengan Checkbox -->
                        <div style="margin-bottom: 20px;">
                            <div style="margin-bottom: 8px;">
                                <strong><i class="fa fa-search"></i> Search Lead by Name:</strong>
                            </div>
                            <input type="text" id="lead-search-input" class="form-control" placeholder="Type lead name to search..."/>
                            <div id="lead-search-results" style="max-height: 300px; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; display: none; margin-top: 5px;">
                                <div id="lead-results-list"></div>
                            </div>
                            
                            <select id="lead-select" class="form-control" style="width: 100%; margin-top: 10px;">
                                <option value="">-- All Leads --</option>
                            </select>
                            
                            <!-- Checkbox Show Only With Coordinates -->
                            <div style="margin-top: 10px; display: flex; align-items: center;">
                                <input type="checkbox" id="show-only-coords-checkbox" style="margin-right: 8px;"/>
                                <label for="show-only-coords-checkbox" style="margin: 0; cursor: pointer;">
                                    <i class="fa fa-map-marker"></i> Show only leads with coordinates
                                </label>
                            </div>
                            
                        </div>
                        
                        <hr/>
                        
                        <!-- Filter by Stage -->
                        <div style="margin-bottom: 20px;">
                            <div style="margin-bottom: 8px;">
                                <strong><i class="fa fa-filter"></i> Filter by Stage:</strong>
                            </div>
                            <select id="stage-filter" class="form-control">
                                <option value="">-- All Stages --</option>
                            </select>
                        </div>
                        
                        <hr/>
                        
                        <!-- Filter by Salesperson -->
                        <div style="margin-bottom: 20px;">
                            <div style="margin-bottom: 8px;">
                                <strong><i class="fa fa-user"></i> Filter by Salesperson:</strong>
                            </div>
                            <select id="salesperson-filter" class="form-control">
                                <option value="">-- All Salespersons --</option>
                            </select>
                        </div>
                        
                        <hr/>
                        
                        <!-- Filter by Status -->
                        <div style="margin-bottom: 20px;">
                            <div style="margin-bottom: 8px;">
                                <strong><i class="fa fa-trophy"></i> Filter by Status:</strong>
                            </div>
                            <select id="status-filter" class="form-control">
                                <option value="">-- All Status --</option>
                                <option value="won">✅ Won</option>
                                <option value="open">🔵 Open</option>
                            </select>
                        </div>
                    </div>
                </div>
                
                <!-- Map Container -->
                <div id="crm-lead-map" style="height: 100%; width: 100%;"/>
            </div>
            
            <!-- Bottom Panel: Legends + Buttons -->
            <div style="position: absolute; bottom: 20px; right: 20px; z-index: 1000; display: flex; gap: 15px; align-items: center; background: rgba(255,255,255,0.95); padding: 8px 15px; border-radius: 40px; box-shadow: 0 2px 10px rgba(0,0,0,0.15);">
                <!-- Legends -->
                <div style="display: flex; gap: 15px; align-items: center;">
                    <span style="font-size: 12px; font-weight: 500; color: #555;">
                        <i class="fa fa-info-circle"></i> Legend:
                    </span>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="display: inline-block; width: 12px; height: 12px; background-color: #28a745; border-radius: 50%;"></span>
                        <span style="font-size: 12px;">Won</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="display: inline-block; width: 12px; height: 12px; background-color: #007bff; border-radius: 50%;"></span>
                        <span style="font-size: 12px;">Open</span>
                    </div>
                </div>
                
                <!-- Separator -->
                <div style="width: 1px; height: 20px; background-color: #ddd;"></div>
                
                <!-- Buttons -->
                <button id="reset-filters-btn" class="btn btn-secondary" style="border-radius: 50px; background-color: #6c757d; color: white; border: none; padding: 6px 14px; cursor: pointer; font-size: 12px;">
                    <i class="fa fa-refresh"></i> Reset Filters
                </button>
                <button id="reset-default-view" class="btn btn-primary" style="border-radius: 50px; padding: 6px 14px; font-size: 12px;">
                    <i class="fa fa-globe"></i> Reset View
                </button>
            </div>
        </div>
    `

    setup() {
        this.notification = useService("notification")
        this.action = useService("action")

        this.state = useState({
            loading: true,
            leads: [],
            filteredLeads: [],
            stages: [],
            salespersons: [],
            selectedLeadId: null,
            searchTerm: '',
            showOnlyWithCoordinates: false,
        })

        this.map = null
        this.markers = []
        this.selectedMarker = null
        this.isFilterMinimized = true

        onWillStart(async () => {
            await this.loadLeads()

        })

        onMounted(() => {
            this.initMap()
            this.setupEventListeners()
            setTimeout(() => {
                this.resetFilters()

                if (this.state.salespersons.length > 0) {
                    this.updateSalespersonFilter()
                }
                if (this.state.stages.length > 0) {
                    this.updateStageFilter()
                }
            }, 100)
        })

        onWillUnmount(() => {
            if (this.map) {
                this.map.remove()
            }
        })

    }

    async loadLeads() {
        try {
            console.log("Loading CRM leads...")
            const response = await fetch("/ara_crm_maps_dashboard/data")
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }
            
            const data = await response.json()
            console.log("Raw data received:", data)
            console.log("Total leads from server:", data.length)
            
            this.state.leads = data
            
            // Update dropdown
            this.updateLeadSelect()
            
            // Update valid leads count
            const validLeads = data.filter(l => l.latitude && l.longitude)
            const countSpan = document.getElementById("valid-leads-count")
            if (countSpan) countSpan.textContent = validLeads.length
            console.log("Leads with coordinates:", validLeads.length)
            
            // Extract unique stages and salespersons
            const stagesSet = new Set()
            const salespersonsSet = new Set()
            
            data.forEach(lead => {
                if (lead.stage && lead.stage !== '' && lead.stage !== null && lead.stage !== 'undefined') {
                    stagesSet.add(lead.stage.trim())
                    console.log("Adding stage:", lead.stage, "for lead:", lead.name)
                }
                
                let salesperson = lead.salesperson || ''
                if (salesperson && salesperson !== '' && salesperson !== null && salesperson !== 'False' && salesperson !== 'false') {
                    salesperson = salesperson.trim()
                    if (salesperson.length > 0) {
                        salespersonsSet.add(salesperson)
                        console.log("Adding salesperson:", salesperson, "for lead:", lead.name)
                    }
                }
            })
            
            this.state.stages = Array.from(stagesSet).sort()
            this.state.salespersons = Array.from(salespersonsSet).sort()
            
            console.log("Unique stages:", this.state.stages)
            console.log("Unique salespersons:", this.state.salespersons)
            
            // Update filters
            this.updateStageFilter()
            this.updateSalespersonFilter()
            
            this.state.filteredLeads = data
            console.log(`Loaded ${this.state.leads.length} CRM leads`)
            // this.resetFilters()

            if (this.map) {
                this.updateMapMarkers()
            }
            
        } catch (error) {
            console.error("Error loading leads:", error)
            this.notification.add(`Failed to load CRM lead data: ${error.message}`, { type: "danger" })
        } finally {
            this.state.loading = false
        }
    }

    updateLeadSelect() {
        const leadSelect = document.getElementById("lead-select")
        if (leadSelect) {
            leadSelect.innerHTML = '<option value="">-- All Leads --</option>'
            this.state.leads.forEach(lead => {
                const option = document.createElement("option")
                option.value = lead.id
                let displayName = lead.name || 'Unnamed'
                if (lead.partner_name) {
                    displayName += ` - ${lead.partner_name}`
                }
                if (lead.latitude && lead.longitude) {
                    displayName += ' 📍'
                } else {
                    displayName += ' ⚠️'
                }
                option.textContent = displayName
                option.setAttribute("data-lat", lead.latitude || '')
                option.setAttribute("data-lon", lead.longitude || '')
                option.setAttribute("data-name", lead.name)
                option.setAttribute("data-status", lead.status || 'open')
                leadSelect.appendChild(option)
            })
        }
    }

    updateStageFilter() {
        const stageFilter = document.getElementById("stage-filter")
        if (stageFilter) {
            console.log("Updating stage filter with stages:", this.state.stages)
            stageFilter.innerHTML = '<option value="">-- All Stages --</option>'
            
            if (this.state.stages && this.state.stages.length > 0) {
                this.state.stages.forEach(stage => {
                    const option = document.createElement("option")
                    option.value = stage
                    option.textContent = stage
                    stageFilter.appendChild(option)
                    console.log("Added stage option:", stage)
                })
            } else {
                const option = document.createElement("option")
                option.value = ""
                option.textContent = "-- No Stages Found --"
                option.disabled = true
                stageFilter.appendChild(option)
            }
        }
    }

    updateSalespersonFilter() {
        const salespersonFilter = document.getElementById("salesperson-filter")
        if (!salespersonFilter) {
            console.error("Salesperson filter element not found!")
            setTimeout(() => this.updateSalespersonFilter(), 100)
            return
        }
        
        console.log("Updating salesperson filter. Data:", this.state.salespersons)
        
        salespersonFilter.innerHTML = ''
        
        const defaultOption = document.createElement("option")
        defaultOption.value = ""
        defaultOption.textContent = "-- All Salespersons --"
        salespersonFilter.appendChild(defaultOption)
        
        if (this.state.salespersons && this.state.salespersons.length > 0) {
            this.state.salespersons.forEach(person => {
                const option = document.createElement("option")
                option.value = person
                option.textContent = person
                salespersonFilter.appendChild(option)
                console.log("Added salesperson option:", person)
            })
        } else {
            const option = document.createElement("option")
            option.value = ""
            option.textContent = "-- No Salespersons Found --"
            option.disabled = true
            salespersonFilter.appendChild(option)
        }
    }

    setupEventListeners() {
        // Filter toggle
        const filterHeader = document.getElementById("filter-header")
        if (filterHeader) {
            filterHeader.onclick = () => this.toggleFilter()
        }
        
        // Lead search input
        const searchInput = document.getElementById("lead-search-input")
        if (searchInput) {
            searchInput.oninput = (e) => {
                this.state.searchTerm = e.target.value
                this.searchLeads(e.target.value)
            }
        }
        
        // Lead select dropdown - PERBAIKAN: Tidak memfilter list, hanya zoom
        const leadSelect = document.getElementById("lead-select")
        if (leadSelect) {
            leadSelect.onchange = (e) => {
                const selectedOption = e.target.selectedOptions[0]
                if (selectedOption && selectedOption.value) {
                    const lat = parseFloat(selectedOption.getAttribute("data-lat"))
                    const lon = parseFloat(selectedOption.getAttribute("data-lon"))
                    const leadName = selectedOption.getAttribute("data-name")
                    
                    if (lat && lon && !isNaN(lat) && !isNaN(lon)) {
                        // Zoom ke lokasi lead
                        this.zoomToLocation(lat, lon, leadName)
                        
                        // Reset dropdown ke "All Leads" agar tidak mengubah filter
                        leadSelect.value = ""
                        
                        // Hanya zoom, tidak mengubah filteredLeads
                        this.minimizeFilter()
                    } else {
                        this.notification.add(`Lead "${leadName}" has no coordinates`, { type: "warning" })
                    }
                }
            }
        }
        
        // Checkbox Show Only With Coordinates
        const coordsCheckbox = document.getElementById("show-only-coords-checkbox")
        if (coordsCheckbox) {
            coordsCheckbox.onchange = (e) => {
                this.state.showOnlyWithCoordinates = e.target.checked
                console.log("Show only coordinates:", this.state.showOnlyWithCoordinates)
                this.applyFilters()
            }
        }
        
        // Stage filter
        const stageFilter = document.getElementById("stage-filter")
        if (stageFilter) {
            stageFilter.onchange = () => {
                console.log("Stage filter changed to:", stageFilter.value)
                this.applyFilters()
            }
        }
        
        // Salesperson filter
        const salespersonFilter = document.getElementById("salesperson-filter")
        if (salespersonFilter) {
            salespersonFilter.onchange = () => {
                console.log("Salesperson filter changed to:", salespersonFilter.value)
                this.applyFilters()
            }
        }
        
        // Status filter
        const statusFilter = document.getElementById("status-filter")
        if (statusFilter) {
            statusFilter.onchange = () => {
                console.log("Status filter changed to:", statusFilter.value)
                this.applyFilters()
            }
        }
        
        // Reset filters button
        const resetFiltersBtn = document.getElementById("reset-filters-btn")
        if (resetFiltersBtn) {
            resetFiltersBtn.onclick = () => this.resetFilters()
        }
        
        // Reset view button
        const resetView = document.getElementById("reset-default-view")
        if (resetView) {
            resetView.onclick = () => this.resetToDefaultView()
        }
    }

    searchLeads(searchTerm) {
        const resultsDiv = document.getElementById("lead-search-results")
        const resultsList = document.getElementById("lead-results-list")
        
        if (!searchTerm || !searchTerm.trim()) {
            if (resultsDiv) resultsDiv.style.display = "none"
            return
        }
        
        const searchTermLower = searchTerm.toLowerCase().trim()
        const matchedLeads = this.state.leads.filter(lead => {
            const nameMatch = lead.name && lead.name.toLowerCase().includes(searchTermLower)
            const partnerMatch = lead.partner_name && lead.partner_name.toLowerCase().includes(searchTermLower)
            const contactMatch = lead.contact_name && lead.contact_name.toLowerCase().includes(searchTermLower)
            return nameMatch || partnerMatch || contactMatch
        })
        
        if (resultsList) {
            resultsList.innerHTML = ""
            
            if (matchedLeads.length > 0) {
                matchedLeads.forEach(lead => {
                    const item = document.createElement("div")
                    item.style.cssText = "padding: 10px; cursor: pointer; border-bottom: 1px solid #eee; transition: background 0.2s;"
                    item.onmouseenter = () => item.style.backgroundColor = "#f0f0f0"
                    item.onmouseleave = () => item.style.backgroundColor = ""
                    
                    const hasCoords = lead.latitude && lead.longitude
                    const coordsIcon = hasCoords ? '📍' : '⚠️'
                    
                    let statusIcon = ''
                    let statusColor = ''
                    if (lead.status === 'won') {
                        statusIcon = '🏆 '
                        statusColor = '#28a745'
                    } else {
                        statusIcon = '🔵 '
                        statusColor = '#007bff'
                    }
                    
                    item.innerHTML = `
                        <div>
                            <strong style="color: ${statusColor}">${statusIcon}${this.escapeHtml(lead.name)}</strong>
                            ${lead.partner_name ? `<div style="font-size: 12px; color: #666;">🏢 ${this.escapeHtml(lead.partner_name)}</div>` : ""}
                            <div style="font-size: 11px; color: #999; margin-top: 4px;">
                                ${coordsIcon} ${hasCoords ? `${lead.latitude}, ${lead.longitude}` : 'No coordinates'}
                                ${lead.stage ? ` | 📊 ${this.escapeHtml(lead.stage)}` : ""}
                                ${lead.salesperson ? ` | 👤 ${this.escapeHtml(lead.salesperson)}` : ""}
                            </div>
                        </div>
                    `
                    item.onclick = () => {
                        if (hasCoords) {
                            this.zoomToLocation(lead.latitude, lead.longitude, lead.name)
                            if (resultsDiv) resultsDiv.style.display = "none"
                            const input = document.getElementById("lead-search-input")
                            if (input) input.value = ""
                            
                            const select = document.getElementById("lead-select")
                            if (select) select.value = ""
                            
                            // Hanya zoom, tidak mengubah filter
                            this.minimizeFilter()
                        } else {
                            this.notification.add(`Lead "${lead.name}" has no coordinates.`, { type: "warning" })
                        }
                    }
                    resultsList.appendChild(item)
                })
                
                if (resultsDiv) resultsDiv.style.display = "block"
            } else {
                if (resultsDiv) resultsDiv.style.display = "none"
            }
        }
    }

    applyFilters() {
        const stageFilterValue = document.getElementById("stage-filter")?.value || ""
        const salespersonFilterValue = document.getElementById("salesperson-filter")?.value || ""
        const statusFilterValue = document.getElementById("status-filter")?.value || ""
        
        console.log("Applying filters - Stage:", stageFilterValue, "Salesperson:", salespersonFilterValue, "Status:", statusFilterValue, "Show only coordinates:", this.state.showOnlyWithCoordinates)
        
        let filtered = [...this.state.leads]
        
        // TIDAK ADA filter berdasarkan selectedLeadId - biar list tetap semua
        
        if (stageFilterValue) {
            filtered = filtered.filter(lead => lead.stage === stageFilterValue)
        }
        
        if (salespersonFilterValue) {
            filtered = filtered.filter(lead => lead.salesperson === salespersonFilterValue)
        }
        
        if (statusFilterValue === "won") {
            filtered = filtered.filter(lead => lead.status === 'won')
        } else if (statusFilterValue === "open") {
            filtered = filtered.filter(lead => lead.status === 'open')
        }
        
        // Filter by coordinates only (dari checkbox)
        if (this.state.showOnlyWithCoordinates) {
            filtered = filtered.filter(lead => lead.latitude && lead.longitude)
        }
        
        this.state.filteredLeads = filtered
        this.updateLeadSelectForFiltered(filtered)
        this.updateMapMarkers()
        
        const totalLeads = filtered.length
        const visibleOnMap = filtered.filter(l => l.latitude && l.longitude).length
        const withoutCoords = totalLeads - visibleOnMap
        
        console.log(`Filter result: ${totalLeads} total leads, ${visibleOnMap} on map, ${withoutCoords} without coordinates`)
        
        if (totalLeads > 0) {
            this.notification.add(`Showing ${totalLeads} leads (${visibleOnMap} on map)`, { type: "info", sticky: false })
        } else {
            this.notification.add(`No leads match the filters`, { type: "warning", sticky: false })
        }
    }

    updateLeadSelectForFiltered(filteredLeads) {
        const leadSelect = document.getElementById("lead-select")
        if (leadSelect) {
            const currentValue = leadSelect.value
            
            leadSelect.innerHTML = '<option value="">-- All Leads --</option>'
            filteredLeads.forEach(lead => {
                const option = document.createElement("option")
                option.value = lead.id
                let displayName = lead.name || 'Unnamed'
                if (lead.partner_name) {
                    displayName += ` - ${lead.partner_name}`
                }
                if (lead.latitude && lead.longitude) {
                    displayName += ' 📍'
                } else {
                    displayName += ' ⚠️'
                }
                option.textContent = displayName
                option.setAttribute("data-lat", lead.latitude || '')
                option.setAttribute("data-lon", lead.longitude || '')
                option.setAttribute("data-name", lead.name)
                leadSelect.appendChild(option)
            })
            
            if (currentValue && Array.from(leadSelect.options).some(opt => opt.value === currentValue)) {
                leadSelect.value = currentValue
            } else {
                // Reset ke "All Leads" jika value tidak ada
                leadSelect.value = ""
            }
        }
    }

    resetFilters() {
        const stageFilter = document.getElementById("stage-filter")
        const salespersonFilter = document.getElementById("salesperson-filter")
        const statusFilter = document.getElementById("status-filter")
        const leadSelect = document.getElementById("lead-select")
        const searchInput = document.getElementById("lead-search-input")
        const coordsCheckbox = document.getElementById("show-only-coords-checkbox")
        
        if (stageFilter) stageFilter.value = ""
        if (salespersonFilter) salespersonFilter.value = ""
        if (statusFilter) statusFilter.value = ""
        if (leadSelect) leadSelect.value = ""
        if (searchInput) searchInput.value = ""
        if (coordsCheckbox) coordsCheckbox.checked = false
        
        this.state.selectedLeadId = null
        this.state.searchTerm = ''
        this.state.showOnlyWithCoordinates = false
        this.state.filteredLeads = [...this.state.leads]
        
        this.updateLeadSelect()
        this.updateMapMarkers()
        
        const totalLeads = this.state.leads.length
        const withCoords = this.state.leads.filter(l => l.latitude && l.longitude).length
        
        console.log(`Reset filters: ${totalLeads} total leads, ${withCoords} with coordinates`)
        this.notification.add(`All filters reset. Showing ${totalLeads} leads (${withCoords} with coordinates)`, { type: "success" })
    }

    zoomToLocation(lat, lon, name) {
        if (!this.map) return
        
        setTimeout(() => {
            this.map.invalidateSize()
            this.map.flyTo([lat, lon], 15, {
                animate: true,
                duration: 1.5,
            })
            
            setTimeout(() => {
                this.highlightMarker(lat, lon)
                
                const marker = this.markers.find(m => {
                    const latLng = m.getLatLng()
                    return Math.abs(latLng.lat - lat) < 0.0001 && Math.abs(latLng.lng - lon) < 0.0001
                })
                
                if (marker) {
                    marker.openPopup()
                }
            }, 1600)
        }, 100)
        
        this.notification.add(`📍 Displaying: ${name}`, { type: "success" })
    }

    highlightMarker(lat, lon) {
        if (this.selectedMarker && this.map) {
            this.map.removeLayer(this.selectedMarker)
        }
        
        const circleIcon = window.L.divIcon({
            html: `<div style="background-color: #FF4444; width: 24px; height: 24px; border-radius: 50%; border: 3px solid #FFD700; box-shadow: 0 0 20px rgba(255, 215, 0, 0.9);"></div>`,
            iconSize: [30, 30],
            className: "highlight-marker",
        })
        
        this.selectedMarker = window.L.marker([lat, lon], { icon: circleIcon }).addTo(this.map)
        
        setTimeout(() => {
            if (this.selectedMarker && this.map) {
                this.map.removeLayer(this.selectedMarker)
                this.selectedMarker = null
            }
        }, 8000)
    }

    initMap() {
        const mapElement = document.getElementById("crm-lead-map")
        if (!mapElement) {
            console.error("Map element not found")
            return
        }
        
        const waitForLeaflet = setInterval(() => {
            if (window.L && window.L.map) {
                clearInterval(waitForLeaflet)
                
                setTimeout(() => {
                    this.map = window.L.map("crm-lead-map").setView([20.0, 0.0], 2)
                    
                    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                        maxZoom: 19,
                    }).addTo(this.map)
                    
                    window.L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(this.map)
                    
                    setTimeout(() => {
                        this.map.invalidateSize()
                        this.updateMapMarkers()
                    }, 100)
                }, 50)
            }
        }, 100)
    }

    updateMapMarkers() {
        if (!this.map) return
        
        this.markers.forEach(marker => {
            if (this.map) this.map.removeLayer(marker)
        })
        this.markers = []
        
        let leadsToShow = this.state.filteredLeads
        
        leadsToShow.forEach(lead => {
            if (lead.latitude && lead.longitude && this.map) {
                let markerColor = "#007bff"
                
                if (lead.status === 'won') {
                    markerColor = "#28a745"
                } else if (lead.status === 'open') {
                    markerColor = "#007bff"
                }
                
                const customIcon = window.L.divIcon({
                    html: `<div style="background-color: ${markerColor}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
                    iconSize: [18, 18],
                    className: "custom-marker",
                })
                
                const marker = window.L.marker([lead.latitude, lead.longitude], { icon: customIcon }).addTo(this.map)
                
                let statusBadge = ''
                if (lead.status === 'won') {
                    statusBadge = '<span style="display: inline-block; background-color: #28a745; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 5px;">🏆 Won</span>'
                } else {
                    statusBadge = '<span style="display: inline-block; background-color: #007bff; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 5px;">🔵 Open</span>'
                }
                
                const popupContent = `
                    <div style="min-width: 280px; font-family: Arial, sans-serif;">
                        <h5 style="margin: 0 0 10px 0; color: #2c3e50;">
                            <strong>${this.escapeHtml(lead.name)}</strong>
                            ${statusBadge}
                        </h5>
                        ${lead.partner_name ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-building"></i> Customer:</strong><br/>
                            ${this.escapeHtml(lead.partner_name)}
                        </div>` : ""}
                        ${lead.contact_name ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-user"></i> Contact:</strong><br/>
                            ${this.escapeHtml(lead.contact_name)}
                        </div>` : ""}
                        ${lead.mobile ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-phone"></i> Mobile:</strong><br/>
                            ${this.escapeHtml(lead.mobile)}
                        </div>` : ""}
                        ${lead.salesperson ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-user-circle"></i> Salesperson:</strong><br/>
                            ${this.escapeHtml(lead.salesperson)}
                        </div>` : ""}
                        ${lead.probability ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-percent"></i> Probability:</strong><br/>
                            <div style="background-color: #e9ecef; border-radius: 10px; height: 10px; overflow: hidden;">
                                <div style="width: ${lead.probability}%; background-color: ${lead.probability >= 80 ? '#28a745' : lead.probability >= 50 ? '#ffc107' : '#dc3545'}; height: 100%;"></div>
                            </div>
                            <span style="font-size: 12px;">${lead.probability}%</span>
                        </div>` : ""}
                        ${lead.stage ? `<div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-tasks"></i> Stage:</strong><br/>
                            <span style="display: inline-block; background-color: #17a2b8; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px;">${this.escapeHtml(lead.stage)}</span>
                        </div>` : ""}
                        <div style="margin-bottom: 8px;">
                            <strong><i class="fa fa-map-marker"></i> Coordinates:</strong><br/>
                            <span style="font-size: 11px; color: #666;">${lead.latitude}, ${lead.longitude}</span>
                        </div>
                        <button class="btn btn-primary btn-sm mt-2" 
                                onclick="window.location.href='/web#id=${lead.id}&model=crm.lead&view=form'"
                                style="width: 100%;">
                            <i class="fa fa-external-link"></i> Open Lead
                        </button>
                    </div>
                `
                
                marker.bindPopup(popupContent, { maxWidth: 350, minWidth: 280 })
                this.markers.push(marker)
            }
        })
        
        console.log(`Updated ${this.markers.length} markers on map`)
    }

    toggleFilter() {
        const filterContent = document.getElementById("filter-content")
        const filterIcon = document.getElementById("filter-icon")
        
        if (filterContent && filterIcon) {
            if (this.isFilterMinimized) {
                filterContent.style.display = "block"
                filterIcon.className = "fa fa-chevron-up"
                this.isFilterMinimized = false
            } else {
                filterContent.style.display = "none"
                filterIcon.className = "fa fa-chevron-down"
                this.isFilterMinimized = true
            }
        }
    }

    minimizeFilter() {
        if (!this.isFilterMinimized) {
            const filterContent = document.getElementById("filter-content")
            const filterIcon = document.getElementById("filter-icon")
            
            if (filterContent && filterIcon) {
                filterContent.style.display = "none"
                filterIcon.className = "fa fa-chevron-down"
                this.isFilterMinimized = true
            }
        }
    }

    resetToDefaultView() {
        if (this.map) {
            this.map.invalidateSize()
            this.map.flyTo([20.0, 0.0], 2, { animate: true, duration: 1.0 })
        }
    }

    escapeHtml(str) {
        if (!str) return ""
        return str.replace(/[&<>]/g, function(m) {
            if (m === '&') return '&amp;'
            if (m === '<') return '&lt;'
            if (m === '>') return '&gt;'
            return m
        })
    }
}

registry.category("actions").add("ara_crm_maps_dashboard_action", CrmLeadMapDashboard)