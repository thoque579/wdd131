let allRoutines = [];
let allExercises = [];
let editingRoutineId = null;
let selectedExercise = null;
let allRoutineExercises = [];
const exerciseDialog = document.querySelector("#exercise-dialog");
const exerciseForm = document.querySelector("#exercise-form");
const API_URL = "https://workout-tracker-api-y75x.onrender.com";

function getExercises() {
    fetch(`${API_URL}/exercises`)
        .then(response => response.json())
        .then(exercises => {
            allExercises = exercises;
            displayExercises(exercises);
            displayRoutines(allRoutines);
        })
        .catch(error => {
            console.error(error);
        });
}


function openExerciseDialog(exercise) {
    if (allRoutines.length === 0) {
        alert("Create a routine first.");
        return;
    }

    selectedExercise = exercise;

    exerciseForm.reset();

    document.querySelector("#selected-exercise").textContent = exercise.name;

    const select = document.querySelector("#routine");
    select.innerHTML = "";

    allRoutines.forEach(routine => {
        const option = document.createElement("option");

        option.value = routine.id;
        option.textContent = routine.name;

        select.appendChild(option);
    });

    exerciseDialog.showModal();
}

document.querySelector("#cancel-exercise").addEventListener("click", () => {
    exerciseDialog.close();
});

function displayExercises(exercises) {
    const exerciseList = document.querySelector("#exercise-list");

    exerciseList.innerHTML = "";

      if (exercises.length === 0) {
        exerciseList.textContent = "No exercises found.";
        return;
    }

    exercises.forEach(exercise => {
        const card = document.createElement("div");
        card.classList.add("exercise-card");

        const name = document.createElement("h3");
        name.textContent = exercise.name;

        const muscleGroup = document.createElement("p");
        muscleGroup.textContent = exercise.muscle_group.name;

        const button = document.createElement("button");
        button.textContent = "Add Exercise";

        button.addEventListener("click", () => {
            openExerciseDialog(exercise);
        });

        card.appendChild(name);
        card.appendChild(muscleGroup);
        card.appendChild(button);

        exerciseList.appendChild(card);
    });
}



function getMuscleGroups() {
    fetch(`${API_URL}/muscle_groups`)
    .then(response => response.json())
    .then(groups => {
        const select = document.querySelector("#muscle-group");
        groups.forEach(group=>{
            const option = document.createElement("option");
            
            option.value = group.id;
            option.textContent = group.name;
            select.appendChild(option);

        });
    })
    .catch(error=> {
        console.log(error);
    });
}




function filterExercises() {
    const search = document.querySelector("#search").value.toLowerCase();
    const muscleGroup = document.querySelector("#muscle-group").value;

    const filtered_exercises = allExercises.filter(exercise => {
        const matches_search = exercise.name.toLowerCase().includes(search);

        const matches_group = muscleGroup === "" || String(exercise.muscle_group.id) === muscleGroup

        return matches_search && matches_group;
    })

    displayExercises(filtered_exercises);
}

document.querySelector("#search").addEventListener("input", filterExercises);

document.querySelector("#muscle-group").addEventListener("change", filterExercises);


const routineDialog = document.querySelector("#routine-dialog");

document.querySelector("#create-routine").addEventListener("click", ()=> {
    editingRoutineId = null;

    routineForm.reset();

    document.querySelector("#routine-title").textContent = "Create Routine";

    routineDialog.showModal();
})

document.querySelector("#cancel-routine").addEventListener("click", () => {
    routineDialog.close();
});


const routineForm = document.querySelector("#routine-form");


function getRoutines() {
    fetch(`${API_URL}/routines`)
        .then(res => res.json())
        .then(routines => {
            allRoutines = routines;
            displayRoutines(routines);
        })
        .catch(error => {
            console.log(error);
        });
}


function displayRoutines(routines) {
    const routineList = document.querySelector("#routine-list");
    routineList.innerHTML = "";

    if (routines.length === 0) {
        routineList.textContent = "No routines created";
        return;
    }

    routines.forEach(routine => {
        const card = document.createElement("div");
        card.classList.add("routine-card");

        const name = document.createElement("h3");
        name.textContent = routine.name;

        const exerciseList = document.createElement("ul");

        const routineExercises = allRoutineExercises.filter(exercise => {
            return exercise.routine_id === routine.id;
        });

        routineExercises.sort((a, b) => a.position - b.position);

        routineExercises.forEach(item => {
            const exercise = allExercises.find(exercise => {
            return exercise.id === item.exercise_id;
        });

        if (exercise) {
            const li = document.createElement("li");

            li.textContent = `${exercise.name} - ${item.target_sets} x ${item.target_reps}`;

            exerciseList.appendChild(li);
            }
        });

        const edit = document.createElement("button");
        edit.textContent = "Edit";

        edit.addEventListener("click", () => {
            editRoutine(routine);
        });

        const remove = document.createElement("button");
        remove.textContent = "Delete";

        remove.addEventListener("click", () => {
            deleteRoutine(routine.id);
        });

        const start = document.createElement("a");
        start.textContent = "Start Workout";
        start.href = `workout.html?routine_id=${routine.id}`;

        card.appendChild(name);
        card.appendChild(exerciseList);
        card.appendChild(edit);
        card.appendChild(remove);
        card.appendChild(start);

        routineList.appendChild(card);
    });
}


function createRoutine(name) {
    fetch(`${API_URL}/routines`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            routine: {
                name: name
            }
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Failed to create routine");
        }

        return response.json();
    })
    .then(routine => {
        routineDialog.close();
        routineForm.reset();
        getRoutines();
    })
    .catch(error => {
        console.error(error);
        alert("Unable to create routine.");
    });
}

function deleteRoutine(id) {
    if (!confirm("Delete this routine?")) {
        return;
    }

    fetch(`${API_URL}/routines/${id}`, {
        method: "DELETE"
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Failed to delete routine");
        }

        getRoutines();
    })
    .catch(error => {
        console.error(error);
        alert("Unable to delete routine.");
    });
}

function editRoutine(routine) {
    editingRoutineId = routine.id

    document.querySelector("#routine-title").textContent = "Edit Routine"
    document.querySelector("#routine-name").value = routine.name;

    routineDialog.showModal();
}

function updateRoutine(id, name) {
    fetch(`${API_URL}/routines/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            routine: {
                name: name
            }
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Failed to update routine");
        }

        routineDialog.close();
        routineForm.reset();
        editingRoutineId = null;

        getRoutines();
    })
    .catch(error => {
        console.error(error);
        alert("Unable to update routine.");
    });
}


routineForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.querySelector("#routine-name").value.trim();

    if (name === "") {
        return;
    }

    if (editingRoutineId !== null) {
        updateRoutine(editingRoutineId, name);
    } else {
        createRoutine(name);
    }
});

function getRoutineExercises() {
    return fetch(`${API_URL}/routine_exercises`)
        .then(response => {
            if (!response.ok) {
                throw new Error("Unable to load routine exercises");
            }

            return response.json();
        })
        .then(exercises => {
            allRoutineExercises = exercises;
            displayRoutines(allRoutines);
        });
}

exerciseForm.addEventListener("submit", event => {
    event.preventDefault();

    const routineId = Number(document.querySelector("#routine").value);
    const sets = Number(document.querySelector("#sets").value);
    const reps = Number(document.querySelector("#reps").value);

    addExerciseToRoutine(routineId, sets, reps);
});

function addExerciseToRoutine(routineId, sets, reps) {
    const exercises = allRoutineExercises.filter(exercise => {
        return exercise.routine_id === routineId;
    });

    const position = Math.max(
        0,
        ...exercises.map(exercise => exercise.position || 0)
    ) + 1;

    fetch(`${API_URL}/routine_exercises`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            routine_exercise: {
                routine_id: routineId,
                exercise_id: selectedExercise.id,
                target_sets: sets,
                target_reps: reps,
                position: position
            }
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Failed to add exercise");
        }

        exerciseDialog.close();
        exerciseForm.reset();

        return getRoutineExercises();
    })
    .catch(error => {
        console.error(error);
        alert("Unable to save or refresh routine exercises.");
    });
}

getExercises();
getMuscleGroups();
getRoutines();

getRoutineExercises().catch(error => {
    console.error(error);
});