package com.caresetu.extension.provisional.sync

data class ProvisionalDoseConfirmBody(
    val operation_id: String,
    val expected_schedule_version: Int,
    val outcome: String
)

data class ProvisionalHandoverOfferBody(
    val expected_version: Int,
    val recipient_id: String
)

data class ProvisionalHandoverReplyBody(
    val expected_version: Int,
    val decision: String
)

data class ProvisionalIncidentRespondBody(
    val action: String,
    val eta_minutes: Int? = null
)

interface ProvisionalCareSetuApi {
    suspend fun getTodayPlan(householdId: String): Map<String, Any?>
    suspend fun offerHandover(householdId: String, taskId: String, body: ProvisionalHandoverOfferBody): Map<String, Any?>
    suspend fun respondHandover(householdId: String, handoverId: String, body: ProvisionalHandoverReplyBody): Map<String, Any?>
    suspend fun completeTask(householdId: String, taskId: String, expectedVersion: Int): Map<String, Any?>
    suspend fun confirmDoseOccurrence(familyId: String, occurrenceId: String, body: ProvisionalDoseConfirmBody): Map<String, Any?>
    suspend fun triggerEmergency(householdId: String, reason: String, isSimulation: Boolean): Map<String, Any?>
    suspend fun respondToEmergency(familyId: String, incidentId: String, body: ProvisionalIncidentRespondBody): Map<String, Any?>
}
