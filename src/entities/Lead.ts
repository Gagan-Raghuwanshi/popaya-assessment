export interface ILeadRaw {
    lead_id: number;
    name: string;
    phone: string;
    email: string;
    property_type: string;
    budget: number | string;
    location: string;
    preferred_property_type: string;
    contact_date: string;
    inquiry_notes: string;
}

export interface ILeadCleaned {
    lead_id: number;
    name: string;
    phone: string;
    email: string;
    property_type: "sale" | "rental";
    budget: number;
    location: string;
    preferred_property_type: string;
    contact_date: string;
    inquiry_notes: string;
    validation: {
        is_valid_email: boolean;
        is_valid_phone: boolean;
        is_valid_budget: boolean;
        is_valid_property_type: boolean;
        is_valid_preferred_property_type: boolean;
        issues: string[];
    };
}

export interface ILeadProfile {
    phone: string;
    name: string;
    email: string;
    records: ILeadCleaned[];
    has_sale: boolean;
    has_rental: boolean;
}

export interface ILeadSummary {
    total_leads: number;
    total_records: number;
    unique_locations: number;
    unique_location_list: string[];
    average_budget_by_type: {
        sale: number | null;
        rental: number | null;
    };
    inquiry_rate: {
        total_records: number;
        timeframe_months: number;
        average_leads_per_month: number;
    };
    property_type_distribution: {
        sale: number;
        rental: number;
    };
    preferred_property_type_distribution: Record<string, number>;
}
