const API_URL = "https://workout-tracker-api-y75x.onrender.com";
let activeRoutine;
let activeWorkout;
let startTime;
let timerInterval;
const routineSelect = document.querySelector("#routine");
const workoutSelection = document.querySelector("#workout-selection");
const activeWorkoutSection = document.querySelector("#active-workout");

function getRoutines() {
    fetch(`${API_URL}/routines`)
        .then(response => response.json())
        .then(routines => {
            routines.forEach(routine => {
                const option = document.createElement("option");
                option.value = routine.id;
                option.textContent = routine.name;
                routineSelect.appendChild(option);
            });

            const params = new URLSearchParams(window.location.search);
            const routineId = params.get("routine_id");

            if (routineId) {
                routineSelect.value = routineId;
            }
        });
}

function getRoutine(id) {
    fetch(`${API_URL}/routines/${id}`)
        .then(response => response.json())
        .then(routine => {
            if (routine.routine_exercises.length === 0) {
                alert("This routine has no exercises.");
                return;
            }

            activeRoutine = routine;

            document.querySelector("#routine-name").textContent =
                routine.name;

            displayWorkoutExercises(routine.routine_exercises);

            workoutSelection.hidden = true;
            activeWorkoutSection.hidden = false;

            startTimer();
        })
        .catch(error => console.error(error));
}

function displayWorkoutExercises(exercises) {
    const exerciseList = document.querySelector("#workout-exercises");

    exerciseList.innerHTML = "";

    exercises.sort((a, b) => a.position - b.position);

    exercises.forEach(item => {
        const card = document.createElement("div");
        card.classList.add("workout-card");

        card.innerHTML = `
            <div class="workout-card-heading">
                <h3></h3>
                <p>Target: ${Number(item.target_sets)} sets x
                    ${Number(item.target_reps)} reps</p>
            </div>

            <div class="workout-card-body">
                <table>
                    <thead>
                        <tr>
                            <th>Set</th>
                            <th>Weight (lbs)</th>
                            <th>Reps</th>
                            <th>Done</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>

                <button type="button" class="add-set">+ Add Set</button>
            </div>
        `;

        card.querySelector("h3").textContent = item.exercise.name;

        const tbody = card.querySelector("tbody");

        for (let i = 0; i < item.target_sets; i++) {
            addSet(tbody, item);
        }

        card.querySelector(".add-set").addEventListener("click", () => {
            addSet(tbody, item);
        });

        exerciseList.appendChild(card);
    });
}

// Add a set
function addSet(tbody, item) {
    const row = document.createElement("tr");
    const setNumber = tbody.children.length + 1;

    row.dataset.exerciseId = item.exercise.id;
    row.dataset.setNumber = setNumber;

    row.innerHTML = `
        <td>${setNumber}</td>
        <td>
            <input type="number" class="weight"
                min="0" step="any" value="0"
                aria-label="Set ${setNumber} weight">
        </td>
        <td>
            <input type="number" class="reps"
                min="1" value="${Number(item.target_reps)}"
                aria-label="Set ${setNumber} reps">
        </td>
        <td>
            <input type="checkbox" class="completed"
                aria-label="Complete set ${setNumber}">
        </td>
    `;

    tbody.appendChild(row);
}

function startTimer() {
    startTime = Date.now();

    clearInterval(timerInterval);

    document.querySelector("#timer").textContent = "00:00:00";

    timerInterval = setInterval(() => {
        const seconds = Math.floor((Date.now() - startTime) / 1000);

        document.querySelector("#timer").textContent =
            new Date(seconds * 1000).toISOString().slice(11, 19);
    }, 1000);
}

function saveData(endpoint, method, data) {
    return fetch(`${API_URL}/${endpoint}`, {
        method: method,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        if (!response.ok) {
            return response.text().then(error => {
                throw new Error(error);
            });
        }

        return response.text().then(text => {
            return text ? JSON.parse(text) : null;
        });
    });
}

function createWorkout() {
    return saveData("workouts", "POST", {
        workout: {
            routine_id: activeRoutine.id,
            started_at: new Date(startTime).toISOString()
        }
    });
}

function saveWorkoutSets(workoutId) {
    const rows = document.querySelectorAll("#workout-exercises tbody tr");
    const requests = [];

    rows.forEach(row => {
        const completed = row.querySelector(".completed").checked;

        if (completed && row.dataset.saved !== "true") {
            const request = saveData(
                `workouts/${workoutId}/workout_sets`,
                "POST",
                {
                    workout_set: {
                        exercise_id: Number(row.dataset.exerciseId),
                        set_number: Number(row.dataset.setNumber),
                        weight: Number(row.querySelector(".weight").value),
                        reps: Number(row.querySelector(".reps").value),
                    }
                }
            ).then(() => {
                row.dataset.saved = "true";
                row.querySelector(".weight").disabled = true;
                row.querySelector(".reps").disabled = true;
                row.querySelector(".completed").disabled = true;
            });

            requests.push(request);
        }
    });

    return Promise.allSettled(requests).then(results => {
        results.forEach(result => {
            if (result.status === "rejected") {
                throw result.reason;
            }
        });
    });
}

function finishWorkout() {
    return saveData(`workouts/${activeWorkout.id}`, "PATCH", {
        workout: {
            ended_at: new Date().toISOString()
        }
    });
}

document.querySelector("#start-workout").addEventListener("click", () => {
    if (routineSelect.value === "") {
        alert("Please select a routine.");
        return;
    }

    getRoutine(routineSelect.value);
});

document.querySelector("#finish-workout").addEventListener("click", () => {
    const completed = document.querySelectorAll(".completed:checked");
    const button = document.querySelector("#finish-workout");
    const cancelButton = document.querySelector("#cancel-workout");

    if (completed.length === 0) {
        alert("Complete at least one set.");
        return;
    }

    for (const checkbox of completed) {
        const row = checkbox.closest("tr");
        const weight = row.querySelector(".weight");
        const reps = row.querySelector(".reps");

        if (!weight.value || !reps.value ||
            !weight.checkValidity() || !reps.checkValidity()) {
            alert("Enter valid weights and reps.");
            return;
        }
    }

    if (!confirm("Finish workout?")) {
        return;
    }

    button.disabled = true;
    cancelButton.disabled = true;

    let request = activeWorkout
        ? Promise.resolve(activeWorkout)
        : createWorkout();

    request
        .then(workout => {
            activeWorkout = workout;
            return saveWorkoutSets(workout.id);
        })
        .then(() => finishWorkout())
        .then(() => {
            clearInterval(timerInterval);
            alert("Workout saved!");
            window.location.href = "progress.html";
        })
        .catch(error => {
            console.error(error);
            alert("Unable to save workout. Check the console.");

            button.disabled = false;
            cancelButton.disabled = Boolean(activeWorkout);
        });
});

document.querySelector("#cancel-workout").addEventListener("click", () => {
    if (activeWorkout) {
        alert("Please finish saving your workout.");
        return;
    }

    if (confirm("Cancel workout?")) {
        clearInterval(timerInterval);
        window.location.reload();
    }
});

getRoutines();