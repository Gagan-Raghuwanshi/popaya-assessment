import { injectable } from "inversify";
import * as fs from "fs";
import * as path from "path";
import {
    ILeadRaw,
    ILeadCleaned,
    ILeadProfile,
    ILeadSummary,
} from "../entities/Lead";

const DATA_DIR = path.resolve(__dirname, "../data");
const SAMPLE_DATA_PATH = path.join(DATA_DIR, "sample_lead_data.json");
const ANALYZED_DATA_PATH = path.join(DATA_DIR, "analyzed_leads.json");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_PROPERTY_TYPES = ["sale", "rental"];
const VALID_PREFERRED_TYPES = ["apartment", "house", "condo", "townhouse"];

@injectable()
export class LeadService {
    //  POST /analyze
    analyzeLeads(): {
        message: string;
        summary: ILeadSummary;
        cleaned_leads: ILeadCleaned[];
        profiles: ILeadProfile[];
    } {
        const raw: ILeadRaw[] = JSON.parse(
            fs.readFileSync(SAMPLE_DATA_PATH, "utf-8")
        );

        const cleaned = raw.map((lead) => this.validateAndClean(lead));

        const profiles = this.buildProfiles(cleaned);
        const summary = this.computeSummary(cleaned, profiles);

        const output = { cleaned_leads: cleaned, profiles, summary };
        fs.writeFileSync(ANALYZED_DATA_PATH, JSON.stringify(output, null, 2), "utf-8");

        return {
            message: "Lead data analyzed and saved successfully.",
            summary,
            cleaned_leads: cleaned,
            profiles,
        };
    }

    getLeadByPhone(phone: string): ILeadProfile | null {
        const data = this.readAnalyzedData();
        if (!data) return null;

        const normalizedPhone = this.normalizePhone(phone);

        const profile = data.profiles.find(
            (p: ILeadProfile) => p.phone === normalizedPhone
        );
        return profile || null;
    }

    getLeadSummary(): ILeadSummary | null {
        const data = this.readAnalyzedData();
        if (!data) return null;
        return data.summary;
    }

    private readAnalyzedData(): {
        cleaned_leads: ILeadCleaned[];
        profiles: ILeadProfile[];
        summary: ILeadSummary;
    } | null {
        if (!fs.existsSync(ANALYZED_DATA_PATH)) return null;
        return JSON.parse(fs.readFileSync(ANALYZED_DATA_PATH, "utf-8"));
    }

    private validateAndClean(raw: ILeadRaw): ILeadCleaned {
        const issues: string[] = [];

        const phone = this.normalizePhone(raw.phone);
        const isValidPhone = this.isValidPhone(phone);
        if (!isValidPhone) issues.push(`Invalid phone: "${raw.phone}"`);

        const email = (raw.email || "").trim().toLowerCase();
        const isValidEmail = EMAIL_REGEX.test(email);
        if (!isValidEmail) issues.push(`Invalid email: "${raw.email}"`);

        let budget: number;
        if (typeof raw.budget === "string") {
            budget = parseFloat(raw.budget);
        } else {
            budget = raw.budget;
        }
        const isValidBudget = !isNaN(budget) && budget > 0;
        if (!isValidBudget) issues.push(`Invalid budget: "${raw.budget}"`);

        const propertyType = (raw.property_type || "").trim().toLowerCase();
        const isValidPropertyType = VALID_PROPERTY_TYPES.includes(propertyType);
        if (!isValidPropertyType)
            issues.push(`Invalid property_type: "${raw.property_type}"`);

        const preferredType = (raw.preferred_property_type || "")
            .trim()
            .toLowerCase();
        const isValidPreferredType = VALID_PREFERRED_TYPES.includes(preferredType);
        if (!isValidPreferredType)
            issues.push(
                `Invalid preferred_property_type: "${raw.preferred_property_type}"`
            );

        const name = (raw.name || "").trim();
        const location = (raw.location || "").trim();
        const contactDate = (raw.contact_date || "").trim();
        const inquiryNotes = (raw.inquiry_notes || "").trim();

        return {
            lead_id: raw.lead_id,
            name,
            phone,
            email,
            property_type: isValidPropertyType
                ? (propertyType as "sale" | "rental")
                : (propertyType as "sale" | "rental"),
            budget: isValidBudget ? budget : budget,
            location,
            preferred_property_type: preferredType,
            contact_date: contactDate,
            inquiry_notes: inquiryNotes,
            validation: {
                is_valid_email: isValidEmail,
                is_valid_phone: isValidPhone,
                is_valid_budget: isValidBudget,
                is_valid_property_type: isValidPropertyType,
                is_valid_preferred_property_type: isValidPreferredType,
                issues,
            },
        };
    }

    private normalizePhone(raw: string): string {
        if (!raw) return "";
        const stripped = raw.replace(/[^\d+]/g, "");
        if (stripped.startsWith("+")) return stripped;
        return `+${stripped}`;
    }

    private isValidPhone(normalized: string): boolean {
        if (!normalized.startsWith("+")) return false;
        const digits = normalized.slice(1);
        return /^\d{10,15}$/.test(digits);
    }

    private buildProfiles(leads: ILeadCleaned[]): ILeadProfile[] {
        const map = new Map<string, ILeadCleaned[]>();

        for (const lead of leads) {
            const existing = map.get(lead.phone) || [];
            existing.push(lead);
            map.set(lead.phone, existing);
        }

        const profiles: ILeadProfile[] = [];
        for (const [phone, records] of map.entries()) {
            const first = records[0];
            profiles.push({
                phone,
                name: first.name,
                email: first.email,
                records,
                has_sale: records.some((r) => r.property_type === "sale"),
                has_rental: records.some((r) => r.property_type === "rental"),
            });
        }

        return profiles;
    }

    private computeSummary(
        leads: ILeadCleaned[],
        profiles: ILeadProfile[]
    ): ILeadSummary {
        const locationSet = new Set(leads.map((l) => l.location));

        const saleLeads = leads.filter((l) => l.property_type === "sale");
        const rentalLeads = leads.filter((l) => l.property_type === "rental");

        const avgSaleBudget =
            saleLeads.length > 0
                ? Math.round(
                    saleLeads.reduce((sum, l) => sum + l.budget, 0) /
                    saleLeads.length
                )
                : null;

        const avgRentalBudget =
            rentalLeads.length > 0
                ? Math.round(
                    rentalLeads.reduce((sum, l) => sum + l.budget, 0) /
                    rentalLeads.length
                )
                : null;

        const dates = leads
            .map((l) => new Date(l.contact_date).getTime())
            .filter((d) => !isNaN(d));

        let timeframeMonths = 1;
        if (dates.length >= 2) {
            const minDate = Math.min(...dates);
            const maxDate = Math.max(...dates);
            const diffMs = maxDate - minDate;
            const diffMonths = diffMs / (1000 * 60 * 60 * 24 * 30);
            timeframeMonths = Math.max(1, Math.round(diffMonths));
        }

        const avgLeadsPerMonth = parseFloat(
            (leads.length / timeframeMonths).toFixed(2)
        );

        const preferredDist: Record<string, number> = {};
        for (const lead of leads) {
            const pref = lead.preferred_property_type || "unknown";
            preferredDist[pref] = (preferredDist[pref] || 0) + 1;
        }

        return {
            total_leads: profiles.length,
            total_records: leads.length,
            unique_locations: locationSet.size,
            unique_location_list: Array.from(locationSet).sort(),
            average_budget_by_type: {
                sale: avgSaleBudget,
                rental: avgRentalBudget,
            },
            inquiry_rate: {
                total_records: leads.length,
                timeframe_months: timeframeMonths,
                average_leads_per_month: avgLeadsPerMonth,
            },
            property_type_distribution: {
                sale: saleLeads.length,
                rental: rentalLeads.length,
            },
            preferred_property_type_distribution: preferredDist,
        };
    }
}
