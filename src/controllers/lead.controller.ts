import { controller, httpGet, httpPost } from "inversify-express-utils";
import { Request, Response } from "express";
import { inject } from "inversify";
import { LeadService } from "../services/lead.service";

@controller("/")
export class LeadController {
    constructor(
        @inject(LeadService) private _leadService: LeadService
    ) { }

    @httpPost("analyze")
    analyze(_req: Request, res: Response) {
        try {
            const result = this._leadService.analyzeLeads();
            return res.status(200).json(result);
        } catch (error: any) {
            return res.status(500).json({
                error: "Failed to analyze lead data.",
                details: error.message,
            });
        }
    }


    @httpGet("lead/:leadPhoneNumber")
    getLeadByPhone(req: Request, res: Response) {
        try {
            const leadPhoneNumber = req.params.leadPhoneNumber as string;

            if (!leadPhoneNumber) {
                return res.status(400).json({ error: "Phone number is required." });
            }

            const profile = this._leadService.getLeadByPhone(leadPhoneNumber);

            if (!profile) {
                return res.status(404).json({
                    error: "Lead not found. Make sure you have run POST /analyze first and the phone number exists.",
                    searched_phone: leadPhoneNumber,
                });
            }

            return res.status(200).json(profile);
        } catch (error: any) {
            return res.status(500).json({
                error: "Failed to retrieve lead data.",
                details: error.message,
            });
        }
    }


    @httpGet("leadSummary")
    getLeadSummary(_req: Request, res: Response) {
        try {
            const summary = this._leadService.getLeadSummary();

            if (!summary) {
                return res.status(404).json({
                    error: "No analyzed data found. Please run POST /analyze first.",
                });
            }

            return res.status(200).json(summary);
        } catch (error: any) {
            return res.status(500).json({
                error: "Failed to retrieve lead summary.",
                details: error.message,
            });
        }
    }
}
