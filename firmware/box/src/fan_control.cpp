/**
 * @file fan_control.cpp
 * @brief BOXINOW Smart Box - Fan Controller Implementation
 */

#include "fan_control.h"

// ============================================================================
// PID CONTROLLER IMPLEMENTATION
// ============================================================================

PIDController::PIDController(float kp, float ki, float kd)
    : _kp(kp), _ki(ki), _kd(kd),
      _integral(0), _prev_error(0),
      _output_min(0), _output_max(255),
      _last_time(0) {}

float PIDController::compute(float error, float dt) {
    if (dt <= 0) return 0;

    // Proportional term
    float p_term = _kp * error;

    // Integral term with anti-windup
    _integral += error * dt;
    _integral = constrain(_integral, _output_min / _ki, _output_max / _ki);
    float i_term = _ki * _integral;

    // Derivative term (with filtering)
    float derivative = (error - _prev_error) / dt;
    float d_term = _kd * derivative;

    // Save previous error
    _prev_error = error;

    // Calculate output
    float output = p_term + i_term + d_term;
    return constrain(output, _output_min, _output_max);
}

void PIDController::reset() {
    _integral = 0;
    _prev_error = 0;
    _last_time = 0;
}

void PIDController::setGains(float kp, float ki, float kd) {
    _kp = kp;
    _ki = ki;
    _kd = kd;
}

void PIDController::setLimits(float min, float max) {
    _output_min = min;
    _output_max = max;
}

// ============================================================================
// FAN CONTROLLER IMPLEMENTATION
// ============================================================================

FanController::FanController()
    : _initialized(false),
      _emergency_stop(false),
      _cold_pid(PID_COLD_KP, PID_COLD_KI, PID_COLD_KD),
      _hot_pid(PID_HOT_KP, PID_HOT_KI, PID_HOT_KD),
      _cold_target(TARGET_TEMP_COLD),
      _hot_target(TARGET_TEMP_HOT),
      _cold_duty(0),
      _hot_duty(0),
      _last_update(0) {}

bool FanController::init() {
    DBG_PRINTLN("Initializing fan controller...");

    _cold_pid.setLimits(FAN_MIN_SPEED, FAN_MAX_SPEED);
    _hot_pid.setLimits(FAN_MIN_SPEED, FAN_MAX_SPEED);

    initPWM();

    _initialized = true;
    DBG_PRINTLN("Fan controller initialized");

    return true;
}

void FanController::initPWM() {
    // Cold zone fan
    ledcSetup(FAN_COLD_PWM_CH, FAN_COLD_PWM_FREQ, FAN_PWM_RES);
    ledcAttachPin(FAN_COLD_PIN, FAN_COLD_PWM_CH);
    ledcWrite(FAN_COLD_PWM_CH, 0);

    // Hot zone fan
    ledcSetup(FAN_HOT_PWM_CH, FAN_HOT_PWM_FREQ, FAN_PWM_RES);
    ledcAttachPin(FAN_HOT_PIN, FAN_HOT_PWM_CH);
    ledcWrite(FAN_HOT_PWM_CH, 0);

    DBG_PRINT("Fans initialized: Cold=%d, Hot=%d\n", FAN_COLD_PIN, FAN_HOT_PIN);
}

void FanController::update(float current_temp_cold, float current_temp_hot) {
    if (!_initialized || _emergency_stop) return;

    uint32_t now = millis();
    float dt = (now - _last_update) / 1000.0f;
    _last_update = now;

    // Safety check
    if (!checkSafety(current_temp_cold, current_temp_hot)) {
        emergencyStop();
        return;
    }

    // Cold zone PID control
    float cold_error = _cold_target - current_temp_cold;
    float cold_output = _cold_pid.compute(cold_error, dt);
    setColdPWM((uint8_t)cold_output);

    // Hot zone PID control
    float hot_error = _hot_target - current_temp_hot;
    float hot_output = _hot_pid.compute(hot_error, dt);
    setHotPWM((uint8_t)hot_output);
}

FanStatus FanController::getStatus() const {
    FanStatus status;
    status.cold_duty = _cold_duty;
    status.hot_duty = _hot_duty;
    status.cold_active = (_cold_duty > 0);
    status.hot_active = (_hot_duty > 0);
    return status;
}

void FanController::emergencyStop() {
    DBG_PRINTLN("EMERGENCY: Stopping all fans!");
    _emergency_stop = true;
    setColdPWM(0);
    setHotPWM(0);
}

bool FanController::checkSafety(float temp_cold, float temp_hot) {
    // Check for over-temperature
    if (temp_hot > TEMP_SAFETY_MAX) {
        DBG_PRINT("SAFETY: Hot zone temp %.1f°C exceeds max %.1f°C\n",
                  temp_hot, TEMP_SAFETY_MAX);
        return false;
    }

    // Check for sensor failure (unreasonable values)
    if (temp_cold < -40.0f || temp_cold > 80.0f) {
        DBG_PRINT("SAFETY: Cold zone temp %.1f°C out of range\n", temp_cold);
        return false;
    }

    if (temp_hot < -40.0f || temp_hot > 100.0f) {
        DBG_PRINT("SAFETY: Hot zone temp %.1f°C out of range\n", temp_hot);
        return false;
    }

    return true;
}

void FanController::clearEmergencyStop() {
    _emergency_stop = false;
    _cold_pid.reset();
    _hot_pid.reset();
    DBG_PRINTLN("Emergency stop cleared");
}

void FanController::setColdPWM(uint8_t duty) {
    _cold_duty = duty;
    ledcWrite(FAN_COLD_PWM_CH, duty);
}

void FanController::setHotPWM(uint8_t duty) {
    _hot_duty = duty;
    ledcWrite(FAN_HOT_PWM_CH, duty);
}
