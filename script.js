/**
 * MediFlow - Patient-Centered Clinical Handoff
 * Data Collection & Validation Module
 * ------------------------------------
 * This JavaScript module defines the data structures and validation logic
 * for the medical history collection workflow. It uses JSDoc for type
 * hinting and includes a factory function to build a fully populated
 * demo record, along with persistence helpers.
 */

// ===========================================================================
// Enums & Constants
// ===========================================================================
const WorkflowStep = Object.freeze({
    PATIENT_STORY: "01_patient_story",
    ADAPTIVE_HISTORY: "02_adaptive_history",
    PATIENT_REVIEW: "03_patient_review",
    CLINICAL_SUMMARY: "04_clinical_summary",
});

const StepStatus = Object.freeze({
    PENDING: "pending",
    IN_PROGRESS: "in_progress",
    COMPLETED: "completed",
    DRAFT: "draft",
});

const Severity = Object.freeze({
    MILD: "mild",
    MODERATE: "moderate",
    HIGH: "high",
});

// ===========================================================================
// Type Definitions (JSDoc)
// ===========================================================================

/**
 * @typedef {Object} ConsentStatus
 * @property {boolean} data_sharing_agreed
 * @property {boolean} withdrawal_allowed
 * @property {string} consent_timestamp
 */

/**
 * @typedef {Object} Symptom
 * @property {string} symptom
 * @property {string} duration
 * @property {string} severity
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} Condition
 * @property {string} condition
 * @property {number} diagnosed_year
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} Medication
 * @property {string} name
 * @property {string} dosage
 * @property {string} frequency
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} Allergy
 * @property {string} allergen
 * @property {string} reaction
 * @property {string} severity
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} Procedure
 * @property {string} procedure
 * @property {number} year
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} FamilyHistory
 * @property {string} relation
 * @property {string} condition
 * @property {boolean} patient_reported
 */

/**
 * @typedef {Object} ClinicalFacts
 * @property {Symptom[]} symptoms
 * @property {Condition[]} conditions
 * @property {Medication[]} medications
 * @property {Allergy[]} allergies
 * @property {Procedure[]} procedures
 * @property {FamilyHistory[]} family_history
 */

/**
 * @typedef {Object} PatientContext
 * @property {string[]} priorities
 * @property {string[]} beliefs_and_barriers
 * @property {string|null} what_has_changed
 * @property {string} language_preference
 * @property {string} health_literacy_level
 * @property {Object} accessibility_needs
 */

/**
 * @typedef {Object} Contradiction
 * @property {string} field
 * @property {string} issue
 * @property {string} action_required
 */

/**
 * @typedef {Object} ClinicalReviewSignals
 * @property {Contradiction[]} contradictions_flagged
 * @property {string[]} missing_critical_fields
 * @property {string[]} needs_follow_up
 * @property {Object} clinician_verified_information
 */

/**
 * @typedef {Object} AuditEntry
 * @property {string} timestamp
 * @property {string} action
 * @property {string} actor
 */

/**
 * @typedef {Object} DataProvenance
 * @property {string} entered_by
 * @property {string[]} edited_by
 * @property {string[]} confirmed_by
 * @property {AuditEntry[]} audit_trail
 */

/**
 * @typedef {Object} PilotMeasures
 * @property {number} completion_rate
 * @property {number} correction_rate
 * @property {number|null} review_time_minutes
 * @property {number} unresolved_data_issues
 * @property {string} minimum_necessary_check
 * @property {string} data_retention_policy
 * @property {boolean} withdrawal_pathway_clear
 */

/**
 * @typedef {Object} WorkflowState
 * @property {Object} patient_story
 * @property {Object} adaptive_history
 * @property {Object} patient_review
 * @property {Object} clinical_summary
 */

/**
 * @typedef {Object} MedicalHistoryRecord
 * @property {string} project
 * @property {string} version
 * @property {string} description
 * @property {string} patient_id
 * @property {string} encounter_id
 * @property {string} collection_timestamp
 * @property {string} collection_channel
 * @property {ConsentStatus} consent_status
 * @property {WorkflowState} workflow_control_points
 * @property {ClinicalFacts} clinical_facts
 * @property {PatientContext} patient_context
 * @property {ClinicalReviewSignals} clinical_review_signals
 * @property {DataProvenance} data_provenance
 * @property {PilotMeasures} quality_and_pilot_measures
 */

// ===========================================================================
// Utility Functions
// ===========================================================================

/**
 * Generate a UUID v4 string.
 * @returns {string}
 */
function generateUUID() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

/**
 * Get the current ISO timestamp.
 * @returns {string}
 */
function nowISO() {
    return new Date().toISOString();
}

/**
 * Generate a unique encounter ID based on the current date/time.
 * @returns {string}
 */
function generateEncounterId() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `ENC-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(
        d.getHours()
    )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

// ===========================================================================
// Validation Logic
// ===========================================================================

/**
 * Validate the critical fields of a record and return an array of missing fields.
 * @param {ClinicalFacts} clinicalFacts
 * @returns {string[]}
 */
function findMissingCriticalFields(clinicalFacts) {
    const critical = [];
    if (!clinicalFacts.allergies || clinicalFacts.allergies.length === 0) {
        critical.push("allergies");
    }
    if (!clinicalFacts.medications || clinicalFacts.medications.length === 0) {
        critical.push("medications");
    }
    return critical;
}

/**
 * Validate a MedicalHistoryRecord object.
 * Throws an Error if validation fails.
 * @param {MedicalHistoryRecord} record
 */
function validateRecord(record) {
    if (!record.patient_id || record.patient_id.length < 8) {
        throw new Error("Validation Error: patient_id must be a valid unique identifier.");
    }

    // Auto-flag missing critical fields into review signals
    const missing = findMissingCriticalFields(record.clinical_facts);
    record.clinical_review_signals.missing_critical_fields = missing;

    // Ensure timestamps are valid ISO strings
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z?$/;
    if (!isoRegex.test(record.collection_timestamp)) {
        throw new Error("Validation Error: collection_timestamp must be a valid ISO string.");
    }
}

// ===========================================================================
// Factory Function: Build a Demo Record
// ===========================================================================

/**
 * Build a fully populated demo record matching the MediFlow schema.
 * @returns {MedicalHistoryRecord}
 */
function buildDemoRecord() {
    const now = nowISO();

    /** @type {MedicalHistoryRecord} */
    const record = {
        project: "MediFlow | Patient-Centered Clinical Handoff",
        version: "1.0.0",
        description:
            "Data collection schema for medical history intake, designed to capture facts, context, and trust while maintaining clinical review loops.",
        patient_id: "UUID-1234-5678-90AB",
        encounter_id: "ENC-2026-10-30-001",
        collection_timestamp: now,
        collection_channel: "patient_portal",
        consent_status: {
            data_sharing_agreed: true,
            withdrawal_allowed: true,
            consent_timestamp: now,
        },
        workflow_control_points: {
            patient_story: {
                status: StepStatus.COMPLETED,
                patient_reported_concern: "I have a persistent cough and fever for the past 3 days.",
                raw_text_input: "Started feeling chills on Monday, cough is dry but getting worse.",
                uncertainty_flags: { not_sure: false, prefer_not_to_answer: false },
            },
            adaptive_history: {
                status: StepStatus.IN_PROGRESS,
                domains_collected: ["symptoms", "medications", "allergies"],
                follow_up_questions_triggered: 2,
                adaptive_logic_used: "If symptom=dry_cough, ask about shortness_of_breath.",
            },
            patient_review: {
                status: StepStatus.PENDING,
                corrections_made_by_patient: [],
                clarifications_needed: ["allergy_list"],
            },
            clinical_summary: {
                status: StepStatus.DRAFT,
                summary_generated: false,
                clinician_verified: false,
                review_gate_passed: false,
            },
        },
        clinical_facts: {
            symptoms: [
                { symptom: "Persistent cough", duration: "3 days", severity: Severity.MODERATE, patient_reported: true },
                { symptom: "Fever", duration: "3 days", severity: Severity.HIGH, patient_reported: true },
            ],
            conditions: [{ condition: "Hypertension", diagnosed_year: 2018, patient_reported: true }],
            medications: [{ name: "Lisinopril", dosage: "10mg", frequency: "once daily", patient_reported: true }],
            allergies: [{ allergen: "Penicillin", reaction: "rash", severity: Severity.MODERATE, patient_reported: true }],
            procedures: [{ procedure: "Appendectomy", year: 2010, patient_reported: true }],
            family_history: [{ relation: "Father", condition: "Type 2 Diabetes", patient_reported: true }],
        },
        patient_context: {
            priorities: ["I want to get back to work soon", "I am worried about taking too many medications"],
            beliefs_and_barriers: ["Prefers natural remedies first", "Has difficulty affording medications"],
            what_has_changed: "Cough has become worse over the last 24 hours.",
            language_preference: "en",
            health_literacy_level: "intermediate",
            accessibility_needs: { large_text: true, screen_reader_compatible: true },
        },
        clinical_review_signals: {
            contradictions_flagged: [
                {
                    field: "Age",
                    issue: "Patient age (28) vs. Condition (Hypertension typically older)",
                    action_required: "clinician_review",
                },
            ],
            missing_critical_fields: [],
            needs_follow_up: ["Confirm if fever exceeds 102°F", "Verify medication adherence for Lisinopril"],
            clinician_verified_information: {
                verified_by: "Dr. Smith",
                verification_timestamp: null,
                distinct_from_patient_reported: true,
            },
        },
        data_provenance: {
            entered_by: "patient",
            edited_by: [],
            confirmed_by: [],
            audit_trail: [{ timestamp: now, action: "patient_created_record", actor: "patient" }],
        },
        quality_and_pilot_measures: {
            completion_rate: 0.75,
            correction_rate: 0.05,
            review_time_minutes: null,
            unresolved_data_issues: 2,
            minimum_necessary_check: "passed",
            data_retention_policy: "6 months post-encounter",
            withdrawal_pathway_clear: true,
        },
    };

    // Run validation to auto-populate missing_critical_fields
    validateRecord(record);
    return record;
}

// ===========================================================================
// Persistence Helpers (Node.js & Browser compatible)
// ===========================================================================

/**
 * Serialize the record to a JSON string.
 * @param {MedicalHistoryRecord} record
 * @returns {string}
 */
function serializeRecord(record) {
    return JSON.stringify(record, null, 2);
}

/**
 * Parse and validate a JSON string into a MedicalHistoryRecord.
 * @param {string} jsonString
 * @returns {MedicalHistoryRecord}
 */
function deserializeRecord(jsonString) {
    const data = JSON.parse(jsonString);
    validateRecord(data);
    return data;
}

/**
 * Save the record to a file (Node.js only).
 * @param {MedicalHistoryRecord} record
 * @param {string} filepath
 */
function saveRecordToFile(record, filepath) {
    // Check if running in Node.js
    if (typeof require !== "undefined" && typeof module !== "undefined") {
        const fs = require("fs");
        fs.writeFileSync(filepath, serializeRecord(record), "utf-8");
        console.log(`✅ Record saved to ${filepath}`);
    } else {
        console.warn("⚠️ saveRecordToFile is only available in Node.js environments.");
    }
}

/**
 * Load a record from a file (Node.js only).
 * @param {string} filepath
 * @returns {MedicalHistoryRecord}
 */
function loadRecordFromFile(filepath) {
    if (typeof require !== "undefined" && typeof module !== "undefined") {
        const fs = require("fs");
        const jsonString = fs.readFileSync(filepath, "utf-8");
        return deserializeRecord(jsonString);
    } else {
        throw new Error("loadRecordFromFile is only available in Node.js environments.");
    }
}

// ===========================================================================
// Summary Printer
// ===========================================================================

/**
 * Print a human-readable summary of the clinical handoff to the console.
 * @param {MedicalHistoryRecord} record
 */
function printSummary(record) {
    console.log("=".repeat(60));
    console.log("MEDIFLOW CLINICAL HANDOFF SUMMARY");
    console.log("=".repeat(60));
    console.log(`Patient ID   : ${record.patient_id}`);
    console.log(`Encounter ID : ${record.encounter_id}`);
    console.log(`Collected At : ${record.collection_timestamp}`);
    console.log(`Channel      : ${record.collection_channel}`);

    console.log("\n--- Workflow Status ---");
    for (const [key, value] of Object.entries(record.workflow_control_points)) {
        console.log(`  ${key.padEnd(22)}: ${value.status}`);
    }

    console.log("\n--- Clinical Facts ---");
    console.log(`  Symptoms     : ${record.clinical_facts.symptoms.map((s) => s.symptom).join(", ")}`);
    console.log(`  Conditions   : ${record.clinical_facts.conditions.map((c) => c.condition).join(", ")}`);
    console.log(`  Medications  : ${record.clinical_facts.medications.map((m) => m.name).join(", ")}`);
    console.log(`  Allergies    : ${record.clinical_facts.allergies.map((a) => a.allergen).join(", ")}`);

    console.log("\n--- Review Signals ---");
    console.log(`  Missing Fields : ${record.clinical_review_signals.missing_critical_fields.join(", ") || "None"}`);
    console.log(`  Follow-ups     : ${record.clinical_review_signals.needs_follow_up.length}`);
    console.log(`  Contradictions : ${record.clinical_review_signals.contradictions_flagged.length}`);

    console.log("\n--- Quality & Pilot ---");
    console.log(`  Completion Rate : ${(record.quality_and_pilot_measures.completion_rate * 100).toFixed(0)}%`);
    console.log(`  Review Time     : ${record.quality_and_pilot_measures.review_time_minutes}`);
    console.log("=".repeat(60));
}

// ===========================================================================
// Entry Point (Node.js & Browser compatible)
// ===========================================================================

if (typeof module !== "undefined" && require.main === module) {
    // Running in Node.js
    const record = buildDemoRecord();
    printSummary(record);
    saveRecordToFile(record, "mediflow_record.json");

    const reloaded = loadRecordFromFile("mediflow_record.json");
    if (reloaded.patient_id === record.patient_id) {
        console.log("\n✅ Round-trip validation successful.");
    } else {
        console.error("\n❌ Round-trip validation failed.");
    }
} else if (typeof window !== "undefined") {
    // Running in Browser: attach to window for easy console testing
    window.MediFlow = {
        buildDemoRecord,
        validateRecord,
        serializeRecord,
        deserializeRecord,
        printSummary,
    };
    console.log("💡 MediFlow loaded. Run `MediFlow.buildDemoRecord()` in the console to test.");
}

// Export for ES modules or CommonJS
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        WorkflowStep,
        StepStatus,
        Severity,
        buildDemoRecord,
        validateRecord,
        serializeRecord,
        deserializeRecord,
        printSummary,
    };
}