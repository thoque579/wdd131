const API_URL = "https://workout-tracker-api-y75x.onrender.com";

let allWorkouts = [];


function displayStatistics() {
    let totalDuration = 0;
    let totalVolume = 0;

    allWorkouts.forEach(workout => {
        totalDuration += calculateDuration(workout);
        totalVolume += calculateTotalVolume(workout);
    });

    const minutes = Math.floor(totalDuration);
    const seconds = Math.floor((totalDuration * 60) % 60);

    document.querySelector("#total-duration").textContent =
        `${minutes}m ${seconds}s`;

    document.querySelector("#total-workouts").textContent =
        allWorkouts.length;

    document.querySelector("#total-volume").textContent =
        `${totalVolume.toLocaleString()} lbs`;
}


function calculateDuration(workout) {
    const start = new Date(workout.started_at);
    const end = new Date(workout.ended_at);

    const duration = (end - start) / 60000;

    return duration;
}


function calculateTotalVolume(workout) {
    let volume = 0;

    workout.workout_sets.forEach(set => {
        volume += set.weight * set.reps;
    });

    return volume;
}


function getWorkouts() {
    fetch(`${API_URL}/workouts`)
        .then(res => res.json())
        .then(workouts => {
            allWorkouts = workouts.filter(workout => workout.ended_at);

            allWorkouts.sort((a, b) =>
                new Date(b.started_at) - new Date(a.started_at)
            );

            displayStatistics();
            displayPersonalRecords();
            displayExerciseHistory();
            filterWorkoutHistory();
        })
        .catch(error => {
            console.log(error);
        });
}


function getExercises() {
    fetch(`${API_URL}/exercises`)
        .then(res => res.json())
        .then(exercises => {
            const select = document.querySelector("#exercise");

            exercises.forEach(exercise => {
                const option = document.createElement("option");

                option.value = exercise.id;
                option.textContent = exercise.name;

                select.appendChild(option);
            });
        })
        .catch(error => {
            console.log(error);
        });
}


// Get routines
function getRoutines() {
    fetch(`${API_URL}/routines`)
        .then(res => res.json())
        .then(routines => {
            const select = document.querySelector("#routine-filter");

            routines.forEach(routine => {
                const option = document.createElement("option");

                option.value = routine.id;
                option.textContent = routine.name;

                select.appendChild(option);
            });
        })
        .catch(error => {
            console.log(error);
        });
}


function displayPersonalRecords() {
    const records = {};

    allWorkouts.forEach(workout => {
        workout.workout_sets.forEach(set => {
            const id = set.exercise_id;

            if (!records[id] || Number(set.weight) > Number(records[id].weight)) {
                records[id] = set;
            }
        });
    });

    const personalRecords = Object.values(records);
    const recordList = document.querySelector("#record-list");

    recordList.innerHTML = "";

    personalRecords.forEach(record => {
        const item = document.createElement("div");
        item.classList.add("record-item");

        const name = document.createElement("p");
        name.textContent = record.exercise.name;

        const weight = document.createElement("p");
        weight.classList.add("record-weight");
        weight.textContent = `${record.weight} lbs x ${record.reps} reps`;

        item.appendChild(name);
        item.appendChild(weight);

        recordList.appendChild(item);
    });

    document.querySelector("#total-records").textContent =
        personalRecords.length;
}


function addRow(table, values) {
    const row = document.createElement("tr");

    values.forEach(value => {
        const cell = document.createElement("td");

        cell.textContent = value;
        row.appendChild(cell);
    });

    table.appendChild(row);
}


function displayExerciseHistory() {
    const exerciseId = document.querySelector("#exercise").value;
    const range = document.querySelector("#workout-range").value;
    const history = document.querySelector("#exercise-history");

    history.innerHTML = "";

    if (!exerciseId) {
        return;
    }

    let count = 0;

    allWorkouts.forEach(workout => {
        const sets = workout.workout_sets.filter(set =>
            set.exercise_id === Number(exerciseId)
        );

        if (sets.length === 0) {
            return;
        }

        if (range !== "all" && count >= Number(range)) {
            return;
        }

        sets.sort((a, b) => b.weight - a.weight);

        const bestSet = sets[0];
        const date = new Date(workout.started_at).toLocaleDateString();

        addRow(history, [
            date,
            `${bestSet.weight} lbs`,
            bestSet.reps
        ]);

        count++;
    });
}


function displayWorkoutHistory(workouts) {
    const history = document.querySelector("#workout-history");

    history.innerHTML = "";

    workouts.forEach(workout => {
        const date = new Date(workout.started_at).toLocaleDateString();
        const duration = calculateDuration(workout);
        const volume = calculateTotalVolume(workout);

        const minutes = Math.floor(duration);
        const seconds = Math.floor((duration * 60) % 60);

        addRow(history, [
            date,
            workout.routine.name,
            `${minutes}m ${seconds}s`,
            `${volume.toLocaleString()} lbs`
        ]);
    });
}


function filterWorkoutHistory() {
    const routineId = document.querySelector("#routine-filter").value;
    const days = document.querySelector("#date-range").value;

    let workouts = allWorkouts;

    if (routineId !== "") {
        workouts = workouts.filter(workout =>
            workout.routine_id === Number(routineId)
        );
    }

    if (days !== "all") {
        const date = new Date();

        date.setDate(date.getDate() - Number(days));

        workouts = workouts.filter(workout =>
            new Date(workout.started_at) >= date
        );
    }

    displayWorkoutHistory(workouts);
}


document.querySelector("#exercise")
    .addEventListener("change", displayExerciseHistory);

document.querySelector("#workout-range")
    .addEventListener("change", displayExerciseHistory);

document.querySelector("#routine-filter")
    .addEventListener("change", filterWorkoutHistory);

document.querySelector("#date-range")
    .addEventListener("change", filterWorkoutHistory);


getExercises();
getRoutines();
getWorkouts();