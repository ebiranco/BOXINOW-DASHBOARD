/**
 * @file fan_control.h
 * @brief BOXINOW Smart Box - Fan Controller
 *
 * PID-based fan control for cold and hot zones with
 * safety shutdown and PWM output.
 */

#ifndef FAN_CONTROL_H
#define FAN_CONTROL_H

#include <Arduino.h>
#include "config.h"
#include "types.h"

/**
 * @brief PID Controller class
 */
class PIDController {
public:
    /**
     * @brief Construct PID controller
     * @param kp Proportional gain
     * @param ki Integral gain
     * @param kd Derivative gain
     */
    PIDController(float kp, float ki, float kd);

    /**
     * @brief Compute PID output
     * @param error Current error (setpoint - process variable)
     * @param dt Time delta in seconds
     * @return Control output
     */
    float compute(float error, float dt);

    /**
     * @brief Reset PID state
     */
    void reset();

    /**
     * @brief Set PID gains
     * @param kp Proportional gain
     * @param ki Integral gain
     * @param kd Derivative gain
     */
    void setGains(float kp, float ki, float kd);

    /**
     * @brief Set output limits
     * @param min Minimum output
     * @param max Maximum output
     */
    void setLimits(float min, float max);

private:
    float _kp;              ///< Proportional gain
    float _ki;              ///< Integral gain
    float _kd;              ///< Derivative gain
    float _integral;        ///< Integral accumulator
    float _prev_error;      ///< Previous error
    float _output_min;      ///< Minimum output
    float _output_max;      ///< Maximum output
    uint32_t _last_time;    ///< Last computation time
};

/**
 * @brief Fan Controller class
 */
class FanController {
public:
    FanController();

    /**
     * @brief Initialize fan PWM channels
     * @return true on success
     */
    bool init();

    /**
     * @brief Update fan control (call in FreeRTOS task)
     * @param current_temp_cold Current cold zone temperature
     * @param current_temp_hot Current hot zone temperature
     */
    void update(float current_temp_cold, float current_temp_hot);

    /**
     * @brief Get cold zone fan duty cycle
     * @return PWM duty cycle (0-255)
     */
    uint8_t getColdDuty() const { return _cold_duty; }

    /**
     * @brief Get hot zone fan duty cycle
     * @return PWM duty cycle (0-255)
     */
    uint8_t getHotDuty() const { return _hot_duty; }

    /**
     * @brief Get fan status
     * @return FanStatus structure
     */
    FanStatus getStatus() const;

    /**
     * @brief Set cold zone target temperature
     * @param temp Target temperature in Celsius
     */
    void setColdTarget(float temp) { _cold_target = temp; }

    /**
     * @brief Set hot zone target temperature
     * @param temp Target temperature in Celsius
     */
    void setHotTarget(float temp) { _hot_target = temp; }

    /**
     * @brief Get cold zone target temperature
     * @return Target temperature in Celsius
     */
    float getColdTarget() const { return _cold_target; }

    /**
     * @brief Get hot zone target temperature
     * @return Target temperature in Celsius
     */
    float getHotTarget() const { return _hot_target; }

    /**
     * @brief Emergency stop all fans
     */
    void emergencyStop();

    /**
     * @brief Check safety conditions
     * @param temp_cold Current cold zone temperature
     * @param temp_hot Current hot zone temperature
     * @return true if safe to operate
     */
    bool checkSafety(float temp_cold, float temp_hot);

    /**
     * @brief Check if safety shutdown occurred
     * @return true if emergency stopped
     */
    bool isEmergencyStopped() const { return _emergency_stop; }

    /**
     * @brief Clear emergency stop flag
     */
    void clearEmergencyStop();

private:
    bool _initialized;              ///< Initialization status
    bool _emergency_stop;           ///< Emergency stop flag

    PIDController _cold_pid;        ///< Cold zone PID controller
    PIDController _hot_pid;         ///< Hot zone PID controller

    float _cold_target;             ///< Cold zone target temperature
    float _hot_target;              ///< Hot zone target temperature

    uint8_t _cold_duty;             ///< Cold zone current duty
    uint8_t _hot_duty;              ///< Hot zone current duty

    uint32_t _last_update;          ///< Last update timestamp

    /**
     * @brief Set PWM duty cycle for cold zone
     * @param duty Duty cycle (0-255)
     */
    void setColdPWM(uint8_t duty);

    /**
     * @brief Set PWM duty cycle for hot zone
     * @param duty Duty cycle (0-255)
     */
    void setHotPWM(uint8_t duty);

    /**
     * @brief Initialize PWM channels
     */
    void initPWM();
};

#endif // FAN_CONTROL_H
