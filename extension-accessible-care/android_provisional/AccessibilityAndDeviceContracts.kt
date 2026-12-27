package com.caresetu.extension.provisional.accessibility

enum class SensoryReceiveChannel {
    VISUAL_LARGE,
    SCREEN_READER,
    SPOKEN_TTS,
    TACTILE_CADENCE,
    BRAILLE_READY
}

enum class SensorySendChannel {
    LARGE_TOUCH,
    PICTURE_BOARD,
    SWITCH_SCAN,
    VOICE_STT,
    KEYBOARD_OR_DPAD,
    BLUETOOTH_BUTTON
}

data class ProvisionalAccessibilityProfile(
    val elderId: String,
    val familyId: String,
    val receiveChannels: Set<SensoryReceiveChannel>,
    val sendChannels: Set<SensorySendChannel>,
    val highContrast: Boolean,
    val largeFontScale: Float = 1.25f,
    val scanIntervalMs: Long = 1800L,
    val repeatCooldownMs: Long = 900L,
    val tactileDistinctionTested: Boolean = false
)

object ProvisionalTactileCadences {
    val SERVICE_RECORDED_MS = longArrayOf(0, 180)
    val CAREGIVER_ACCEPTED_MS = longArrayOf(0, 180, 120, 180)
    val HELP_UNCONFIRMED_MS = longArrayOf(0, 650)
    val DISPATCH_FAILED_MS = longArrayOf(0, 120, 80, 120, 80, 420)
}

interface ProvisionalAssistDeviceBridge {
    fun pairDevice(deviceAddress: String, elderId: String): Boolean
    fun unpairDevice(deviceAddress: String): Boolean
    fun onDeviceButtonEvent(
        deviceAddress: String,
        pressType: String,
        receivedAtEpochMs: Long,
        hasPhoneNetwork: Boolean
    ): String
}

enum class FallClassification {
    NORMAL_MOVEMENT,
    PHONE_DROP_ONLY,
    SUSPECTED_HUMAN_FALL_10S_PROMPT
}

interface ProvisionalFallProtectionMonitor {
    val promptCountdownSeconds: Int
        get() = 10

    fun classifySensorWindow(
        freeFallPeakG: Float,
        postImpactMotionVariance: Float,
        orientationChanged: Boolean
    ): FallClassification
}
