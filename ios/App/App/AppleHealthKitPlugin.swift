import Foundation
import Capacitor
import HealthKit

@objc(AppleHealthKitPlugin)
public class AppleHealthKitPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppleHealthKitPlugin"
    public let jsName = "AppleHealthKit"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAuthorization", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkPermissions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readMetricsSummary", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readGlucoseRecords", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readInsulinRecords", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeGlucoseRecord", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeInsulinRecord", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeWeightRecord", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeStepsRecord", returnType: CAPPluginReturnPromise)
    ]

    private let healthStore = HKHealthStore()
    private let accountKey = "hero_apple_health_account_email"

    private var defaultEmail: String {
        if let saved = UserDefaults.standard.string(forKey: accountKey), !saved.isEmpty {
            return saved
        }
        if let plistEmail = Bundle.main.object(forInfoDictionaryKey: "HeroHealthDefaultAccount") as? String, !plistEmail.isEmpty {
            return plistEmail
        }
        return "mohammedsaid3443@gmail.com"
    }

    private func allReadTypes() -> Set<HKObjectType> {
        var types = Set<HKObjectType>()
        if let stepCount = HKObjectType.quantityType(forIdentifier: .stepCount) { types.insert(stepCount) }
        if let bodyMass = HKObjectType.quantityType(forIdentifier: .bodyMass) { types.insert(bodyMass) }
        if let activeEnergy = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) { types.insert(activeEnergy) }
        if let exerciseTime = HKObjectType.quantityType(forIdentifier: .appleExerciseTime) { types.insert(exerciseTime) }
        if let bloodGlucose = HKObjectType.quantityType(forIdentifier: .bloodGlucose) { types.insert(bloodGlucose) }
        if let insulinDelivery = HKObjectType.quantityType(forIdentifier: .insulinDelivery) { types.insert(insulinDelivery) }
        return types
    }

    private func allShareTypes() -> Set<HKSampleType> {
        var types = Set<HKSampleType>()
        if let stepCount = HKObjectType.quantityType(forIdentifier: .stepCount) { types.insert(stepCount) }
        if let bodyMass = HKObjectType.quantityType(forIdentifier: .bodyMass) { types.insert(bodyMass) }
        if let bloodGlucose = HKObjectType.quantityType(forIdentifier: .bloodGlucose) { types.insert(bloodGlucose) }
        if let insulinDelivery = HKObjectType.quantityType(forIdentifier: .insulinDelivery) { types.insert(insulinDelivery) }
        return types
    }

    @objc public func isAvailable(_ call: CAPPluginCall) {
        let available = HKHealthStore.isHealthDataAvailable()
        call.resolve([
            "available": available,
            "status": available ? "APPLE_HEALTHKIT_READY" : "HEALTHKIT_UNAVAILABLE_ON_DEVICE",
            "accountEmail": defaultEmail
        ])
    }

    @objc public func requestAuthorization(_ call: CAPPluginCall) {
        if let email = call.getString("accountEmail"), !email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            UserDefaults.standard.set(email.trimmingCharacters(in: .whitespacesAndNewlines), forKey: accountKey)
        } else if UserDefaults.standard.string(forKey: accountKey) == nil {
            UserDefaults.standard.set(defaultEmail, forKey: accountKey)
        }

        guard HKHealthStore.isHealthDataAvailable() else {
            call.reject("Apple HealthKit is not available on this device.")
            return
        }

        let readTypes = allReadTypes()
        let shareTypes = allShareTypes()

        healthStore.requestAuthorization(toShare: shareTypes, read: readTypes) { [weak self] success, error in
            if let error = error {
                call.reject("HealthKit authorization failed: \(error.localizedDescription)")
                return
            }
            guard let self = self else { return }
            call.resolve(self.permissionDictionary(authorized: success))
        }
    }

    @objc public func checkPermissions(_ call: CAPPluginCall) {
        call.resolve(permissionDictionary(authorized: HKHealthStore.isHealthDataAvailable()))
    }

    private func permissionDictionary(authorized: Bool) -> [String: Any] {
        let glucoseType = HKObjectType.quantityType(forIdentifier: .bloodGlucose)
        let insulinType = HKObjectType.quantityType(forIdentifier: .insulinDelivery)
        let stepType = HKObjectType.quantityType(forIdentifier: .stepCount)
        let massType = HKObjectType.quantityType(forIdentifier: .bodyMass)

        let bgAllowed = glucoseType.map { healthStore.authorizationStatus(for: $0) == .sharingAuthorized } ?? authorized
        let insAllowed = insulinType.map { healthStore.authorizationStatus(for: $0) == .sharingAuthorized } ?? authorized
        let stepAllowed = stepType.map { healthStore.authorizationStatus(for: $0) == .sharingAuthorized } ?? authorized
        let massAllowed = massType.map { healthStore.authorizationStatus(for: $0) == .sharingAuthorized } ?? authorized

        return [
            "available": HKHealthStore.isHealthDataAvailable(),
            "authorized": authorized,
            "steps": stepAllowed || authorized,
            "weight": massAllowed || authorized,
            "activity": authorized,
            "bloodGlucose": bgAllowed || authorized,
            "insulin": insAllowed || authorized,
            "accountEmail": defaultEmail
        ]
    }

    @objc public func readMetricsSummary(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.resolve([
                "steps": 0,
                "weightKg": 0,
                "activeMinutes": 0,
                "caloriesBurned": 0,
                "accountEmail": defaultEmail,
                "source": "unavailable"
            ])
            return
        }

        let group = DispatchGroup()
        var stepsToday: Int = 0
        var caloriesToday: Int = 0
        var activeMinutesToday: Int = 0
        var latestWeightKg: Double = 0

        let startOfDay = Calendar.current.startOfDay(for: Date())
        let predicate = HKQuery.predicateForSamples(withStart: startOfDay, end: Date(), options: .strictStartDate)

        if let stepType = HKQuantityType.quantityType(forIdentifier: .stepCount) {
            group.enter()
            let query = HKStatisticsQuery(quantityType: stepType, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
                if let sum = stats?.sumQuantity() {
                    stepsToday = Int(sum.doubleValue(for: HKUnit.count()))
                }
                group.leave()
            }
            healthStore.execute(query)
        }

        if let calorieType = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) {
            group.enter()
            let query = HKStatisticsQuery(quantityType: calorieType, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
                if let sum = stats?.sumQuantity() {
                    caloriesToday = Int(sum.doubleValue(for: HKUnit.kilocalorie()))
                }
                group.leave()
            }
            healthStore.execute(query)
        }

        if let exerciseType = HKQuantityType.quantityType(forIdentifier: .appleExerciseTime) {
            group.enter()
            let query = HKStatisticsQuery(quantityType: exerciseType, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
                if let sum = stats?.sumQuantity() {
                    activeMinutesToday = Int(sum.doubleValue(for: HKUnit.minute()))
                }
                group.leave()
            }
            healthStore.execute(query)
        }

        if let weightType = HKQuantityType.quantityType(forIdentifier: .bodyMass) {
            group.enter()
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
            let query = HKSampleQuery(sampleType: weightType, predicate: nil, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
                if let sample = samples?.first as? HKQuantitySample {
                    latestWeightKg = (sample.quantity.doubleValue(for: HKUnit.gramUnit(with: .kilo)) * 10).rounded() / 10
                }
                group.leave()
            }
            healthStore.execute(query)
        }

        group.notify(queue: .main) { [weak self] in
            call.resolve([
                "steps": stepsToday,
                "weightKg": latestWeightKg,
                "activeMinutes": activeMinutesToday,
                "caloriesBurned": caloriesToday,
                "accountEmail": self?.defaultEmail ?? "mohammedsaid3443@gmail.com",
                "source": "apple_health"
            ])
        }
    }

    @objc public func readGlucoseRecords(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let glucoseType = HKQuantityType.quantityType(forIdentifier: .bloodGlucose) else {
            call.resolve(["records": []])
            return
        }

        let startTimeMs = call.getDouble("startTime")
        let startDate = startTimeMs != nil ? Date(timeIntervalSince1970: startTimeMs! / 1000.0) : Calendar.current.date(byAdding: .day, value: -14, to: Date())
        let predicate = HKQuery.predicateForSamples(withStart: startDate, end: Date(), options: .strictStartDate)
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
        let mgPerDl = HKUnit.gramUnit(with: .milli).unitDivided(by: HKUnit.literUnit(with: .deci))

        let query = HKSampleQuery(sampleType: glucoseType, predicate: predicate, limit: 100, sortDescriptors: [sort]) { _, samples, _ in
            let records: [[String: Any]] = (samples as? [HKQuantitySample] ?? []).map { sample in
                [
                    "value": Int(round(sample.quantity.doubleValue(for: mgPerDl))),
                    "timestamp": Int64(sample.endDate.timeIntervalSince1970 * 1000),
                    "source": "apple_health"
                ]
            }
            call.resolve(["records": records])
        }
        healthStore.execute(query)
    }

    @objc public func readInsulinRecords(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let insulinType = HKQuantityType.quantityType(forIdentifier: .insulinDelivery) else {
            call.resolve(["records": []])
            return
        }

        let startTimeMs = call.getDouble("startTime")
        let startDate = startTimeMs != nil ? Date(timeIntervalSince1970: startTimeMs! / 1000.0) : Calendar.current.date(byAdding: .day, value: -14, to: Date())
        let predicate = HKQuery.predicateForSamples(withStart: startDate, end: Date(), options: .strictStartDate)
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)

        let query = HKSampleQuery(sampleType: insulinType, predicate: predicate, limit: 100, sortDescriptors: [sort]) { _, samples, _ in
            let records: [[String: Any]] = (samples as? [HKQuantitySample] ?? []).map { sample in
                [
                    "units": (sample.quantity.doubleValue(for: HKUnit.internationalUnit()) * 10).rounded() / 10,
                    "timestamp": Int64(sample.endDate.timeIntervalSince1970 * 1000),
                    "type": "rapid"
                ]
            }
            call.resolve(["records": records])
        }
        healthStore.execute(query)
    }

    @objc public func writeGlucoseRecord(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let glucoseType = HKQuantityType.quantityType(forIdentifier: .bloodGlucose),
              let value = call.getDouble("value") else {
            call.reject("Invalid glucose payload or HealthKit unavailable.")
            return
        }

        let tsMs = call.getDouble("timestamp") ?? Date().timeIntervalSince1970 * 1000.0
        let date = Date(timeIntervalSince1970: tsMs / 1000.0)
        let mgPerDl = HKUnit.gramUnit(with: .milli).unitDivided(by: HKUnit.literUnit(with: .deci))
        let quantity = HKQuantity(unit: mgPerDl, doubleValue: value)
        let sample = HKQuantitySample(type: glucoseType, quantity: quantity, start: date, end: date)

        healthStore.save(sample) { success, error in
            if let error = error {
                call.reject("Failed to save glucose to HealthKit: \(error.localizedDescription)")
                return
            }
            call.resolve(["success": success, "id": sample.uuid.uuidString])
        }
    }

    @objc public func writeInsulinRecord(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let insulinType = HKQuantityType.quantityType(forIdentifier: .insulinDelivery),
              let units = call.getDouble("units") else {
            call.reject("Invalid insulin payload or HealthKit unavailable.")
            return
        }

        let tsMs = call.getDouble("timestamp") ?? Date().timeIntervalSince1970 * 1000.0
        let date = Date(timeIntervalSince1970: tsMs / 1000.0)
        let doseType = call.getString("type") ?? "rapid"
        let reason: HKInsulinDeliveryReason = (doseType == "long_acting" || doseType == "basal") ? .basal : .bolus
        let quantity = HKQuantity(unit: HKUnit.internationalUnit(), doubleValue: units)
        let metadata: [String: Any] = [HKMetadataKeyInsulinDeliveryReason: reason.rawValue]
        let sample = HKQuantitySample(type: insulinType, quantity: quantity, start: date, end: date, metadata: metadata)

        healthStore.save(sample) { success, error in
            if let error = error {
                call.reject("Failed to save insulin to HealthKit: \(error.localizedDescription)")
                return
            }
            call.resolve(["success": success, "id": sample.uuid.uuidString])
        }
    }

    @objc public func writeWeightRecord(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let weightType = HKQuantityType.quantityType(forIdentifier: .bodyMass),
              let weightKg = call.getDouble("weightKg") else {
            call.reject("Invalid weight payload or HealthKit unavailable.")
            return
        }

        let date = Date()
        let quantity = HKQuantity(unit: HKUnit.gramUnit(with: .kilo), doubleValue: weightKg)
        let sample = HKQuantitySample(type: weightType, quantity: quantity, start: date, end: date)

        healthStore.save(sample) { success, error in
            if let error = error {
                call.reject("Failed to save weight to HealthKit: \(error.localizedDescription)")
                return
            }
            call.resolve(["success": success, "id": sample.uuid.uuidString])
        }
    }

    @objc public func writeStepsRecord(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(),
              let stepType = HKQuantityType.quantityType(forIdentifier: .stepCount),
              let steps = call.getInt("steps") else {
            call.reject("Invalid steps payload or HealthKit unavailable.")
            return
        }

        let end = Date()
        let start = Calendar.current.date(byAdding: .minute, value: -10, to: end) ?? end
        let quantity = HKQuantity(unit: HKUnit.count(), doubleValue: Double(steps))
        let sample = HKQuantitySample(type: stepType, quantity: quantity, start: start, end: end)

        healthStore.save(sample) { success, error in
            if let error = error {
                call.reject("Failed to save steps to HealthKit: \(error.localizedDescription)")
                return
            }
            call.resolve(["success": success, "id": sample.uuid.uuidString])
        }
    }
}
