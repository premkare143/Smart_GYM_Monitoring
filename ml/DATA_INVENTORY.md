# Dataset Inventory (Smart Gym Management System)

Generated from full workspace scan. Total data files identified: 108


## `backups\2026-11-10T10-09-48-593Z\assignmenthistories.json`

- **File Size**: 0.00 KB (2 bytes)
- **Format**: .JSON
- **Structure**: List with 0 items
- **Notes**: Non-tabular or complex structured data.


---

## `backups\2026-11-10T10-09-48-593Z\changerequests.json`

- **File Size**: 0.00 KB (2 bytes)
- **Format**: .JSON
- **Structure**: List with 0 items
- **Notes**: Non-tabular or complex structured data.


---

## `backups\2026-11-10T10-09-48-593Z\dietplans.json`

- **File Size**: 0.00 KB (2 bytes)
- **Format**: .JSON
- **Structure**: List with 0 items
- **Notes**: Non-tabular or complex structured data.


---

## `backups\2026-11-10T10-09-48-593Z\passwordresetrequests.json`

- **File Size**: 0.00 KB (2 bytes)
- **Format**: .JSON
- **Structure**: List with 0 items
- **Notes**: Non-tabular or complex structured data.


---

## `backups\2026-11-10T10-09-48-593Z\timeslots.json`

- **File Size**: 8.52 KB (8722 bytes)
- **Format**: .JSON
- **Row Count**: 24
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `_id` | str | 0 | 0.0% |
| `trainer` | str | 0 | 0.0% |
| `day` | str | 0 | 0.0% |
| `startTime` | str | 0 | 0.0% |
| `endTime` | str | 0 | 0.0% |
| `shift` | str | 0 | 0.0% |
| `isBooked` | bool | 0 | 0.0% |
| `bookedBy` | object | 24 | 100.0% |
| `isActive` | bool | 0 | 0.0% |
| `createdAt` | str | 0 | 0.0% |
| `updatedAt` | str | 0 | 0.0% |
| `__v` | int64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "_id": "6af022811b4f81ea72de13e6",
  "trainer": "6af022801b4f81ea72de13e2",
  "day": "Monday",
  "startTime": "07:00 AM",
  "endTime": "08:00 AM",
  "shift": "morning",
  "isBooked": "False",
  "bookedBy": "None",
  "isActive": "True",
  "createdAt": "2026-11-08T07:19:29.087Z",
  "updatedAt": "2026-11-08T07:19:36.303Z",
  "__v": "0"
}
```


---

## `backups\2026-11-10T10-09-48-593Z\users.json`

- **File Size**: 6.84 KB (7006 bytes)
- **Format**: .JSON
- **Row Count**: 7
- **Column Count**: 43
- **Parse Warning**: Could not fully inspect tabular contents: unhashable type: 'list'


---

## `backups\2026-11-10T10-09-48-593Z\workoutplanchangerequests.json`

- **File Size**: 0.87 KB (886 bytes)
- **Format**: .JSON
- **Row Count**: 2
- **Column Count**: 11
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `_id` | str | 0 | 0.0% |
| `member` | str | 0 | 0.0% |
| `trainer` | str | 0 | 0.0% |
| `reason` | str | 0 | 0.0% |
| `status` | str | 0 | 0.0% |
| `newPlanId` | str | 0 | 0.0% |
| `trainerNote` | str | 0 | 0.0% |
| `fulfilledAt` | str | 0 | 0.0% |
| `createdAt` | str | 0 | 0.0% |
| `updatedAt` | str | 0 | 0.0% |
| `__v` | int64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "_id": "6af03f82b7dfbcf3c215cd5d",
  "member": "6af022811b4f81ea72de13fe",
  "trainer": "6af022801b4f81ea72de13e2",
  "reason": "Shoulder has healed! Please provide an updated routine with different exercise variations.",
  "status": "fulfilled",
  "newPlanId": "6af03f82b7dfbcf3c215cd5f",
  "trainerNote": "",
  "fulfilledAt": "2026-11-08T09:23:14.790Z",
  "createdAt": "2026-11-08T09:23:14.561Z",
  "updatedAt": "2026-11-08T09:23:14.791Z",
  "__v": "0"
}
```


---

## `backups\2026-11-10T10-09-48-593Z\workoutplans.json`

- **File Size**: 132.31 KB (135481 bytes)
- **Format**: .JSON
- **Row Count**: 21
- **Column Count**: 13
- **Parse Warning**: Could not fully inspect tabular contents: unhashable type: 'list'


---

## `backups\2026-11-10T10-09-48-593Z\workoutsuggestions.json`

- **File Size**: 221.93 KB (227256 bytes)
- **Format**: .JSON
- **Row Count**: 14
- **Column Count**: 23
- **Parse Warning**: Could not fully inspect tabular contents: unhashable type: 'list'


---

## `ml\data\processed\clean_exercises.csv`

- **File Size**: 3.53 KB (3613 bytes)
- **Format**: .CSV
- **Row Count**: 36
- **Column Count**: 8
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `primary_muscle` | str | 0 | 0.0% |
| `secondary_muscles` | str | 3 | 8.3% |
| `equipment` | str | 0 | 0.0% |
| `movement_type` | str | 0 | 0.0% |
| `level` | str | 0 | 0.0% |
| `mechanics` | str | 0 | 0.0% |
| `contraindications` | str | 15 | 41.7% |

### Sample Row (Record 1):
```json
{
  "name": "Flat Dumbbell Bench Press",
  "primary_muscle": "Chest",
  "secondary_muscles": "Triceps, Anterior Deltoids",
  "equipment": "Dumbbells, Flat Bench",
  "movement_type": "Push",
  "level": "Beginner",
  "mechanics": "Compound",
  "contraindications": "Shoulder Impingement"
}
```


---

## `ml\data\processed\clean_exercises.json`

- **File Size**: 4.67 KB (4781 bytes)
- **Format**: .JSON
- **Row Count**: 18
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `primary_muscle` | str | 0 | 0.0% |
| `secondary_muscles` | str | 0 | 0.0% |
| `equipment` | str | 0 | 0.0% |
| `movement_type` | str | 0 | 0.0% |
| `level` | str | 0 | 0.0% |
| `contraindications` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Flat Dumbbell Bench Press",
  "primary_muscle": "Chest",
  "secondary_muscles": "Triceps, Anterior Deltoids",
  "equipment": "Dumbbells, Flat Bench",
  "movement_type": "Push",
  "level": "Beginner",
  "contraindications": "Shoulder Impingement"
}
```


---

## `ml\data\processed\clean_indian_foods.csv`

- **File Size**: 44.79 KB (45865 bytes)
- **Format**: .CSV
- **Row Count**: 618
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `name_hindi` | str | 544 | 88.0% |
| `category` | str | 462 | 74.8% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `carbs_g` | float64 | 0 | 0.0% |
| `fiber_g` | float64 | 0 | 0.0% |
| `is_veg` | bool | 0 | 0.0% |
| `is_vegan` | bool | 0 | 0.0% |
| `is_non_veg` | bool | 0 | 0.0% |
| `is_dairy` | bool | 0 | 0.0% |
| `is_egg` | bool | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Goat, shoulder, meat",
  "name_hindi": "nan",
  "category": "Animal Meat",
  "energy_kcal": "188.0",
  "protein_g": "20.3",
  "fat_g": "11.9",
  "carbs_g": "0.0",
  "fiber_g": "0.0",
  "is_veg": "False",
  "is_vegan": "False",
  "is_non_veg": "True",
  "is_dairy": "False"
}
```


---

## `ml\data\processed\clean_indian_foods.json`

- **File Size**: 191.78 KB (196382 bytes)
- **Format**: .JSON
- **Row Count**: 618
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `name_hindi` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `carbs_g` | float64 | 0 | 0.0% |
| `fiber_g` | float64 | 0 | 0.0% |
| `is_veg` | bool | 0 | 0.0% |
| `is_vegan` | bool | 0 | 0.0% |
| `is_non_veg` | bool | 0 | 0.0% |
| `is_dairy` | bool | 0 | 0.0% |
| `is_egg` | bool | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Goat, shoulder, meat",
  "name_hindi": "",
  "category": "Animal Meat",
  "energy_kcal": "188.0",
  "protein_g": "20.3",
  "fat_g": "11.9",
  "carbs_g": "0.0",
  "fiber_g": "0.0",
  "is_veg": "False",
  "is_vegan": "False",
  "is_non_veg": "True",
  "is_dairy": "False"
}
```


---

## `ml\data\processed\clean_supplements.csv`

- **File Size**: 48.56 KB (49726 bytes)
- **Format**: .CSV
- **Row Count**: 521
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_name` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `serving_amount_mg` | float64 | 0 | 0.0% |
| `upper_limit_mg` | float64 | 500 | 96.0% |
| `target_goal` | str | 0 | 0.0% |
| `clinical_warnings` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_name": "Super K with Advanced K2 Complex",
  "ingredient": "Vitamin C",
  "category": "vitamin",
  "serving_amount_mg": "10.0",
  "upper_limit_mg": "2000.0",
  "target_goal": "general_fitness",
  "clinical_warnings": "Drink adequate water"
}
```


---

## `ml\data\processed\clean_supplements.json`

- **File Size**: 140.47 KB (143838 bytes)
- **Format**: .JSON
- **Row Count**: 521
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_name` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `serving_amount_mg` | float64 | 0 | 0.0% |
| `upper_limit_mg` | float64 | 500 | 96.0% |
| `target_goal` | str | 0 | 0.0% |
| `clinical_warnings` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_name": "Super K with Advanced K2 Complex",
  "ingredient": "Vitamin C",
  "category": "vitamin",
  "serving_amount_mg": "10.0",
  "upper_limit_mg": "2000.0",
  "target_goal": "general_fitness",
  "clinical_warnings": "Drink adequate water"
}
```


---

## `ml\data\raw\anuvaad_indb\Anuvaad_INDB_2024.11.xlsx`

- **File Size**: 1038.65 KB (1063574 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 1014
- **Column Count**: 82
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 0 | 0.0% |
| `fibre_g` | float64 | 0 | 0.0% |
| `sfa_mg` | float64 | 0 | 0.0% |
| `mufa_mg` | float64 | 0 | 0.0% |
| `pufa_mg` | float64 | 0 | 0.0% |
| `cholesterol_mg` | float64 | 0 | 0.0% |
| `calcium_mg` | float64 | 0 | 0.0% |
| `phosphorus_mg` | float64 | 0 | 0.0% |
| `magnesium_mg` | float64 | 0 | 0.0% |
| `sodium_mg` | float64 | 0 | 0.0% |
| `potassium_mg` | float64 | 0 | 0.0% |
| `iron_mg` | float64 | 0 | 0.0% |
| `copper_mg` | float64 | 0 | 0.0% |
| `selenium_ug` | float64 | 0 | 0.0% |
| `chromium_mg` | float64 | 0 | 0.0% |
| `manganese_mg` | float64 | 0 | 0.0% |
| `molybdenum_mg` | float64 | 0 | 0.0% |
| `zinc_mg` | float64 | 0 | 0.0% |
| `vita_ug` | float64 | 0 | 0.0% |
| `vite_mg` | float64 | 0 | 0.0% |
| `vitd2_ug` | float64 | 0 | 0.0% |
| `vitd3_ug` | float64 | 0 | 0.0% |
| ... and 52 more columns | | | |

### Sample Row (Record 1):
```json
{
  "food_code": "ASC001",
  "food_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "energy_kj": "68.1615219116211",
  "energy_kcal": "16.144298553466797",
  "carb_g": "2.5819475650787354",
  "protein_g": "0.3878859877586365",
  "fat_g": "0.5320665240287781",
  "freesugar_g": "2.576009511947632",
  "fibre_g": "0.0",
  "sfa_mg": "321.4964294433594",
  "mufa_mg": "144.18052673339844"
}
```


---

## `ml\data\raw\indian_nutrition_data\animal-meat.json`

- **File Size**: 27.79 KB (28461 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\cereals-and-millets.json`

- **File Size**: 12.40 KB (12700 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\condiments-and-spices.json`

- **File Size**: 14.23 KB (14569 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\edible-oils-and-fats.json`

- **File Size**: 1.71 KB (1749 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\egg-and-egg-products.json`

- **File Size**: 6.03 KB (6179 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\foods-simple.json`

- **File Size**: 58.68 KB (60085 bytes)
- **Format**: .JSON
- **Row Count**: 620
- **Column Count**: 6
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `hindi` | str | 0 | 0.0% |
| `cal` | int64 | 0 | 0.0% |
| `pro` | float64 | 0 | 0.0% |
| `fat` | float64 | 0 | 0.0% |
| `carb` | float64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Amaranth seed, black",
  "hindi": "Ramdana",
  "cal": "356",
  "pro": "14.6",
  "fat": "5.7",
  "carb": "60.0"
}
```


---

## `ml\data\raw\indian_nutrition_data\foods.json`

- **File Size**: 251.63 KB (257666 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['metadata', 'categories', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\fresh-water-fish-and-shellfish.json`

- **File Size**: 4.21 KB (4310 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\fruits.json`

- **File Size**: 33.37 KB (34168 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\grain-legumes.json`

- **File Size**: 12.26 KB (12557 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\green-leafy-vegetables.json`

- **File Size**: 18.27 KB (18710 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\marine-fish.json`

- **File Size**: 39.90 KB (40862 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\marine-mollusks.json`

- **File Size**: 2.84 KB (2912 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\marine-shellfish.json`

- **File Size**: 3.25 KB (3332 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\milk-and-milk-products.json`

- **File Size**: 4.99 KB (5112 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\miscellaneous-foods.json`

- **File Size**: 0.85 KB (873 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\mushrooms.json`

- **File Size**: 1.66 KB (1699 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\nuts-and-oil-seeds.json`

- **File Size**: 11.64 KB (11915 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\other-vegetables.json`

- **File Size**: 35.61 KB (36464 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\poultry.json`

- **File Size**: 7.39 KB (7572 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\roots-and-tubers.json`

- **File Size**: 9.57 KB (9802 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\indian_nutrition_data\sugars.json`

- **File Size**: 2.86 KB (2931 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\lindsayjaacks_indb\INDB.xlsx`

- **File Size**: 1038.66 KB (1063585 bytes)
- **Format**: .XLSX
- **Sheets**: Nutrient Data
- **Row Count**: 1014
- **Column Count**: 82
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 0 | 0.0% |
| `fibre_g` | float64 | 0 | 0.0% |
| `sfa_mg` | float64 | 0 | 0.0% |
| `mufa_mg` | float64 | 0 | 0.0% |
| `pufa_mg` | float64 | 0 | 0.0% |
| `cholesterol_mg` | float64 | 0 | 0.0% |
| `calcium_mg` | float64 | 0 | 0.0% |
| `phosphorus_mg` | float64 | 0 | 0.0% |
| `magnesium_mg` | float64 | 0 | 0.0% |
| `sodium_mg` | float64 | 0 | 0.0% |
| `potassium_mg` | float64 | 0 | 0.0% |
| `iron_mg` | float64 | 0 | 0.0% |
| `copper_mg` | float64 | 0 | 0.0% |
| `selenium_ug` | float64 | 0 | 0.0% |
| `chromium_mg` | float64 | 0 | 0.0% |
| `manganese_mg` | float64 | 0 | 0.0% |
| `molybdenum_mg` | float64 | 0 | 0.0% |
| `zinc_mg` | float64 | 0 | 0.0% |
| `vita_ug` | float64 | 0 | 0.0% |
| `vite_mg` | float64 | 0 | 0.0% |
| `vitd2_ug` | float64 | 0 | 0.0% |
| `vitd3_ug` | float64 | 0 | 0.0% |
| ... and 52 more columns | | | |

### Sample Row (Record 1):
```json
{
  "food_code": "ASC001",
  "food_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "energy_kj": "68.1615219116211",
  "energy_kcal": "16.144298553466797",
  "carb_g": "2.5819475650787354",
  "protein_g": "0.3878859877586365",
  "fat_g": "0.5320665240287781",
  "freesugar_g": "2.576009511947632",
  "fibre_g": "0.0",
  "sfa_mg": "321.4964294433594",
  "mufa_mg": "144.18052673339844"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\UK_fct.xlsx`

- **File Size**: 50.72 KB (51940 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 144
- **Column Count**: 44
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | float64 | 87 | 60.4% |
| `food_code_org` | str | 0 | 0.0% |
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | object | 0 | 0.0% |
| `energy_kcal` | object | 0 | 0.0% |
| `carb_g` | object | 0 | 0.0% |
| `protein_g` | object | 0 | 0.0% |
| `fat_g` | object | 0 | 0.0% |
| `freesugar_g` | object | 0 | 0.0% |
| `fibre_g` | object | 29 | 20.1% |
| `sfa_mg` | object | 2 | 1.4% |
| `mufa_mg` | object | 2 | 1.4% |
| `pufa_mg` | object | 2 | 1.4% |
| `cholesterol_mg` | object | 2 | 1.4% |
| `calcium_mg` | object | 0 | 0.0% |
| `phosphorus_mg` | object | 0 | 0.0% |
| `magnesium_mg` | object | 0 | 0.0% |
| `sodium_mg` | object | 0 | 0.0% |
| `potassium_mg` | object | 0 | 0.0% |
| `iron_mg` | object | 0 | 0.0% |
| `copper_mg` | object | 0 | 0.0% |
| `selenium_ug` | object | 0 | 0.0% |
| `chromium_mg` | float64 | 144 | 100.0% |
| `manganese_mg` | object | 0 | 0.0% |
| `molybdenum_mg` | float64 | 144 | 100.0% |
| `zinc_mg` | object | 0 | 0.0% |
| `vita_ug` | object | 2 | 1.4% |
| `vite_mg` | object | 0 | 0.0% |
| ... and 14 more columns | | | |

### Sample Row (Record 1):
```json
{
  "retention_factor": "nan",
  "food_code_org": "UK-13-146",
  "food_code": "G509",
  "food_name": "Agar, dried",
  "primarysource": "ukfct",
  "energy_kj": "67",
  "energy_kcal": "16",
  "carb_g": "Tr",
  "protein_g": "1.3",
  "fat_g": "1.2",
  "freesugar_g": "Tr",
  "fibre_g": "nan"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\USDA_nrf.xlsx`

- **File Size**: 40.91 KB (41888 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 270
- **Column Count**: 28
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | int64 | 0 | 0.0% |
| `Retention Description` | str | 0 | 0.0% |
| `usda_rf_calcium` | int64 | 0 | 0.0% |
| `usda_rf_iron` | int64 | 0 | 0.0% |
| `usda_rf_magnesium` | int64 | 0 | 0.0% |
| `usda_rf_phosphorus` | int64 | 0 | 0.0% |
| `usda_rf_potassium` | int64 | 0 | 0.0% |
| `usda_rf_sodium` | int64 | 0 | 0.0% |
| `usda_rf_zinc` | int64 | 0 | 0.0% |
| `usda_rf_copper` | int64 | 0 | 0.0% |
| `usda_rf_vitc` | int64 | 0 | 0.0% |
| `usda_rf_vitb1` | int64 | 0 | 0.0% |
| `usda_rf_vitb2` | int64 | 0 | 0.0% |
| `usda_rf_vitb3` | int64 | 0 | 0.0% |
| `usda_rf_vitb6` | int64 | 0 | 0.0% |
| `usda_rf_folate_food` | int64 | 0 | 0.0% |
| `usda_rf_vitb9` | int64 | 0 | 0.0% |
| `usda_rf_folate_total` | int64 | 0 | 0.0% |
| `usda_rf_choline` | int64 | 0 | 0.0% |
| `usda_rf_vitb12` | int64 | 0 | 0.0% |
| `usda_rf_vita_iu` | int64 | 0 | 0.0% |
| `usda_rf_vita_re` | int64 | 0 | 0.0% |
| `usda_rf_alcohol` | int64 | 0 | 0.0% |
| `usda_rf_carotene_beta` | int64 | 0 | 0.0% |
| `usda_rf_carotene_alpha` | int64 | 0 | 0.0% |
| `usda_rf_cryptoxanthin` | int64 | 0 | 0.0% |
| `usda_rf_lycopene` | int64 | 0 | 0.0% |
| `usda_rf_lutein` | int64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "retention_factor": "1",
  "Retention Description": "CHEESE,BAKED",
  "usda_rf_calcium": "100",
  "usda_rf_iron": "100",
  "usda_rf_magnesium": "100",
  "usda_rf_phosphorus": "100",
  "usda_rf_potassium": "100",
  "usda_rf_sodium": "100",
  "usda_rf_zinc": "100",
  "usda_rf_copper": "100",
  "usda_rf_vitc": "65",
  "usda_rf_vitb1": "75"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\US_fct.xlsx`

- **File Size**: 128.96 KB (132051 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 54
- **Column Count**: 44
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | float64 | 27 | 50.0% |
| `food_code_org` | str | 0 | 0.0% |
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | int64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 9 | 16.7% |
| `fibre_g` | float64 | 8 | 14.8% |
| `sfa_mg` | float64 | 4 | 7.4% |
| `mufa_mg` | float64 | 22 | 40.7% |
| `pufa_mg` | float64 | 23 | 42.6% |
| `cholesterol_mg` | float64 | 7 | 13.0% |
| `calcium_mg` | float64 | 5 | 9.3% |
| `phosphorus_mg` | float64 | 29 | 53.7% |
| `magnesium_mg` | float64 | 28 | 51.9% |
| `sodium_mg` | float64 | 2 | 3.7% |
| `potassium_mg` | float64 | 18 | 33.3% |
| `iron_mg` | float64 | 5 | 9.3% |
| `copper_mg` | float64 | 29 | 53.7% |
| `selenium_ug` | float64 | 30 | 55.6% |
| `chromium_mg` | float64 | 54 | 100.0% |
| `manganese_mg` | float64 | 37 | 68.5% |
| `molybdenum_mg` | float64 | 53 | 98.1% |
| `zinc_mg` | float64 | 22 | 40.7% |
| `vita_ug` | float64 | 26 | 48.1% |
| `vite_mg` | float64 | 32 | 59.3% |
| ... and 14 more columns | | | |

### Sample Row (Record 1):
```json
{
  "retention_factor": "nan",
  "food_code_org": "US-806341",
  "food_code": "G536",
  "food_name": "AJWAIN SEED WHOLE ORGANIC SPICES",
  "primarysource": "usda",
  "energy_kj": "995.792",
  "energy_kcal": "238",
  "carb_g": "47.62",
  "protein_g": "23.81",
  "fat_g": "0.0",
  "freesugar_g": "0.0",
  "fibre_g": "47.6"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\Units.xlsx`

- **File Size**: 27.69 KB (28353 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 345
- **Column Count**: 5
- **Duplicate Rows**: 23

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `Food items` | str | 100 | 29.0% |
| `Units` | str | 18 | 5.2% |
| `Units.1` | str | 23 | 6.7% |
| `Remarks` | str | 338 | 98.0% |
| `Source` | str | 175 | 50.7% |

### Sample Row (Record 1):
```json
{
  "Food items": "1 cup",
  "Units": "240ml",
  "Units.1": "240g",
  "Remarks": "nan",
  "Source": "nan"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\recipe_links.xlsx`

- **File Size**: 16.94 KB (17351 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 150
- **Column Count**: 3
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `Food Names` | str | 0 | 0.0% |
| `Food Code` | str | 0 | 0.0% |
| `Link` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "Food Names": "Woodapple juice (Bel ka sharbat)",
  "Food Code": "OSR001",
  "Link": "https://www.betterbutter.in/recipe/32734/wood-apple-bael-juice/\u00a0"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\recipes.xlsx`

- **File Size**: 697.65 KB (714393 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 10271
- **Column Count**: 13
- **Duplicate Rows**: 139

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `ingredient_name_org` | str | 0 | 0.0% |
| `amount_org` | object | 6 | 0.1% |
| `unit_org` | str | 1425 | 13.9% |
| `food_code_org` | str | 123 | 1.2% |
| `food_name_org` | str | 0 | 0.0% |
| `food_code` | str | 123 | 1.2% |
| `food_name` | str | 0 | 0.0% |
| `amount` | float64 | 3 | 0.0% |
| `unit` | str | 3 | 0.0% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "ingredient_name_org": "Milk",
  "amount_org": "50",
  "unit_org": "ml (to taste)",
  "food_code_org": "L002",
  "food_name_org": "Milk, whole, Cow",
  "food_code": "L002",
  "food_name": "Milk, whole, Cow",
  "amount": "50.0"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\recipes_names.xlsx`

- **File Size**: 76.53 KB (78365 bytes)
- **Format**: .XLSX
- **Sheets**: sheet1
- **Row Count**: 1014
- **Column Count**: 5
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual"
}
```


---

## `ml\data\raw\lindsayjaacks_indb\recipes_servingsize.xlsx`

- **File Size**: 96.34 KB (98654 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 1014
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `no_of_servings_org` | object | 86 | 8.5% |
| `no_of_servings` | float64 | 82 | 8.1% |
| `size_of_servings_org` | object | 227 | 22.4% |
| `size_of_servings` | float64 | 82 | 8.1% |
| `servings_unit_org` | str | 299 | 29.5% |
| `servings_unit` | str | 97 | 9.6% |
| `remarks_1` | str | 639 | 63.0% |
| `remarks_2` | str | 1009 | 99.5% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "no_of_servings_org": "2",
  "no_of_servings": "2.0",
  "size_of_servings_org": "1",
  "size_of_servings": "1.0",
  "servings_unit_org": "tea cup",
  "servings_unit": "tea cup",
  "remarks_1": "nan"
}
```


---

## `ml\data\raw\suppdb\interactions_sample.csv`

- **File Size**: 4.54 KB (4644 bytes)
- **Format**: .CSV
- **Row Count**: 30
- **Column Count**: 8
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `supplement` | str | 0 | 0.0% |
| `partner_type` | str | 0 | 0.0% |
| `partner_name` | str | 0 | 0.0% |
| `severity` | str | 0 | 0.0% |
| `mechanism` | str | 0 | 0.0% |
| `effect` | str | 0 | 0.0% |
| `evidence_grade` | str | 0 | 0.0% |
| `source` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "supplement": "St. John's Wort",
  "partner_type": "drug",
  "partner_name": "cyclosporine",
  "severity": "contraindicated",
  "mechanism": "strong CYP3A4 / P-gp induction",
  "effect": "sub-therapeutic immunosuppression; transplant-rejection risk",
  "evidence_grade": "clinical",
  "source": "MedlinePlus"
}
```


---

## `ml\data\raw\suppdb\suppdb_sample.csv`

- **File Size**: 549.23 KB (562416 bytes)
- **Format**: .CSV
- **Row Count**: 2249
- **Column Count**: 26
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_id` | int64 | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `product_name` | str | 0 | 0.0% |
| `upc_barcode` | str | 0 | 0.0% |
| `form_type` | str | 0 | 0.0% |
| `serving_size_count` | float64 | 0 | 0.0% |
| `serving_size_unit` | str | 0 | 0.0% |
| `servings_per_container` | float64 | 378 | 16.8% |
| `ingredient` | str | 0 | 0.0% |
| `ingredient_form` | str | 0 | 0.0% |
| `ingredient_category` | str | 0 | 0.0% |
| `amount_per_serving_mg` | float64 | 0 | 0.0% |
| `is_proprietary_blend` | int64 | 0 | 0.0% |
| `recommended_daily_mg` | float64 | 1596 | 71.0% |
| `upper_safety_limit_mg` | float64 | 1742 | 77.5% |
| `pubchem_cid` | float64 | 1131 | 50.3% |
| `molecular_formula` | str | 1131 | 50.3% |
| `molecular_weight` | float64 | 1131 | 50.3% |
| `inchikey` | str | 1131 | 50.3% |
| `canonical_smiles` | str | 1131 | 50.3% |
| `product_max_pct_ul` | float64 | 597 | 26.5% |
| `product_over_ul_flag` | int64 | 0 | 0.0% |
| `product_interaction_count` | int64 | 0 | 0.0% |
| `dsld_label_id` | int64 | 0 | 0.0% |
| `source_url` | str | 0 | 0.0% |
| `dataset_version` | float64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_id": "20",
  "brand": "Life Extension",
  "product_name": "Super K with Advanced K2 Complex",
  "upc_barcode": "7 37870 17249 9",
  "form_type": "Softgel Capsule",
  "serving_size_count": "1.0",
  "serving_size_unit": "Softgel(s)",
  "servings_per_container": "nan",
  "ingredient": "Vitamin C",
  "ingredient_form": "Ascorbyl Palmitate",
  "ingredient_category": "vitamin",
  "amount_per_serving_mg": "10.0"
}
```


---

## `ml\data\raw\verified_supplement_evidence\condition-ingredient-v1.csv`

- **File Size**: 20.59 KB (21087 bytes)
- **Format**: .CSV
- **Row Count**: 137
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `condition_id` | str | 0 | 0.0% |
| `condition` | str | 0 | 0.0% |
| `canonical_condition_id` | str | 0 | 0.0% |
| `canonical_condition` | str | 0 | 0.0% |
| `relationship` | str | 0 | 0.0% |
| `evidence` | str | 101 | 73.7% |
| `dose` | str | 108 | 78.8% |
| `pmids` | str | 41 | 29.9% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 29 | 21.2% |

### Sample Row (Record 1):
```json
{
  "ingredient_id": "ashwagandha",
  "ingredient": "Ashwagandha",
  "condition_id": "anxiety",
  "condition": "Anxiety",
  "canonical_condition_id": "anxiety",
  "canonical_condition": "Anxiety",
  "relationship": "therapeutic-dose",
  "evidence": "nan",
  "dose": "300-600 mg KSM-66",
  "pmids": "31517876",
  "source": "evidence-engine.clinical_doses",
  "source_url": "nan"
}
```


---

## `ml\data\raw\verified_supplement_evidence\croissant.json`

- **File Size**: 3.55 KB (3632 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['@context', '@type', 'conformsTo', 'name', 'description', 'url', 'sameAs', 'identifier', 'license', 'creator']
- **Notes**: Non-tabular or complex structured data.


---

## `ml\data\raw\verified_supplement_evidence\form-bioavailability-v1.csv`

- **File Size**: 7.05 KB (7216 bytes)
- **Format**: .CSV
- **Row Count**: 39
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `form` | str | 0 | 0.0% |
| `verdict` | str | 5 | 12.8% |
| `absorption` | str | 5 | 12.8% |
| `bioavailability` | str | 18 | 46.2% |
| `best_for` | str | 18 | 46.2% |
| `avoid_for` | str | 29 | 74.4% |
| `clinical_dose` | str | 18 | 46.2% |
| `side_effects` | str | 12 | 30.8% |
| `pmids` | float64 | 35 | 89.7% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 6 | 15.4% |

### Sample Row (Record 1):
```json
{
  "ingredient_id": "ashwagandha",
  "ingredient": "Ashwagandha",
  "form": "Generic Powder",
  "verdict": "poor",
  "absorption": "unstandardized, variable withanolide content",
  "bioavailability": "nan",
  "best_for": "nan",
  "avoid_for": "nan",
  "clinical_dose": "nan",
  "side_effects": "nan",
  "pmids": "nan",
  "source": "evidence-engine.forms"
}
```


---

## `ml\data\raw\verified_supplement_evidence\ingredient-master-v1.csv`

- **File Size**: 4.57 KB (4677 bytes)
- **Format**: .CSV
- **Row Count**: 27
- **Column Count**: 17
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient` | str | 0 | 0.0% |
| `slug` | str | 0 | 0.0% |
| `page` | str | 0 | 0.0% |
| `catalog_size` | int64 | 0 | 0.0% |
| `clinical_dose_target` | str | 14 | 51.9% |
| `top_pick` | str | 0 | 0.0% |
| `top_brand` | str | 0 | 0.0% |
| `top_pick_cost_per_day` | float64 | 0 | 0.0% |
| `cost_per_day_min` | float64 | 0 | 0.0% |
| `cost_per_day_median` | float64 | 0 | 0.0% |
| `top_pick_certification` | str | 16 | 59.3% |
| `category_has_certified_option` | str | 0 | 0.0% |
| `nhanes_deficient_pct` | float64 | 22 | 81.5% |
| `faers_total_events` | float64 | 8 | 29.6% |
| `faers_serious_pct` | float64 | 8 | 29.6% |
| `faers_risk_level` | str | 8 | 29.6% |
| `faers_top_reaction` | str | 8 | 29.6% |

### Sample Row (Record 1):
```json
{
  "ingredient": "Vitamin D3",
  "slug": "vitamin-d3",
  "page": "/vitamin-d/",
  "catalog_size": "7",
  "clinical_dose_target": "1000-2000 IU",
  "top_pick": "Nature Made Vitamin D3 2000 IU",
  "top_brand": "Nature Made",
  "top_pick_cost_per_day": "0.07",
  "cost_per_day_min": "0.07",
  "cost_per_day_median": "0.11",
  "top_pick_certification": "USP Verified",
  "category_has_certified_option": "yes"
}
```


---

## `ml\data\raw\verified_supplement_evidence\medication-depletion-v1.csv`

- **File Size**: 3.86 KB (3949 bytes)
- **Format**: .CSV
- **Row Count**: 21
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `medication` | str | 0 | 0.0% |
| `medication_id` | str | 0 | 0.0% |
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient_depleted` | str | 0 | 0.0% |
| `relationship` | str | 0 | 0.0% |
| `severity` | str | 3 | 14.3% |
| `effect_size` | str | 10 | 47.6% |
| `us_users_millions` | float64 | 3 | 14.3% |
| `mechanism` | str | 3 | 14.3% |
| `pmids` | float64 | 11 | 52.4% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 7 | 33.3% |

### Sample Row (Record 1):
```json
{
  "medication": "Statins (HMG-CoA Reductase Inhibitors)",
  "medication_id": "statin",
  "ingredient_id": "vitamin-d",
  "ingredient_depleted": "Vitamin D",
  "relationship": "depletes",
  "severity": "low",
  "effect_size": "nan",
  "us_users_millions": "92.0",
  "mechanism": "Cholesterol pathway disruption may reduce D3 synthesis",
  "pmids": "nan",
  "source": "matrix.depletions",
  "source_url": "/medications/statins/"
}
```


---

## `ml\data\raw\verified_supplement_evidence\population-need-v1.csv`

- **File Size**: 2.37 KB (2429 bytes)
- **Format**: .CSV
- **Row Count**: 16
- **Column Count**: 9
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `population` | str | 0 | 0.0% |
| `population_id` | str | 0 | 0.0% |
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `deficiency_prevalence` | str | 0 | 0.0% |
| `mechanism` | str | 0 | 0.0% |
| `compounds_with` | str | 11 | 68.8% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 3 | 18.8% |

### Sample Row (Record 1):
```json
{
  "population": "Adults 65+",
  "population_id": "elderly",
  "ingredient_id": "calcium",
  "ingredient": "Calcium",
  "deficiency_prevalence": "30-40%",
  "mechanism": "Reduced absorption + vitamin D deficiency",
  "compounds_with": "ppi",
  "source": "matrix.population_risks",
  "source_url": "nan"
}
```


---

## `ml\data\raw\verified_supplement_evidence\supplement-evidence-v1.csv`

- **File Size**: 13.10 KB (13411 bytes)
- **Format**: .CSV
- **Row Count**: 72
- **Column Count**: 16
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `form` | str | 0 | 0.0% |
| `dose_per_serving` | int64 | 0 | 0.0% |
| `dose_unit` | str | 0 | 0.0% |
| `serving_size` | str | 0 | 0.0% |
| `servings_per_container` | int64 | 0 | 0.0% |
| `price_usd` | float64 | 0 | 0.0% |
| `cost_per_day_usd` | float64 | 0 | 0.0% |
| `third_party_certification` | str | 29 | 40.3% |
| `evidence_grade` | str | 0 | 0.0% |
| `primary_use` | str | 0 | 0.0% |
| `pubmed_ids` | str | 48 | 66.7% |
| `editorial_pick` | str | 25 | 34.7% |
| `amazon_asin` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Nature Made Biotin 2500 mcg Extra Strength",
  "brand": "Nature Made",
  "category": "biotin",
  "form": "biotin",
  "dose_per_serving": "2500",
  "dose_unit": "mcg",
  "serving_size": "1 softgel",
  "servings_per_container": "150",
  "price_usd": "9.49",
  "cost_per_day_usd": "0.06",
  "third_party_certification": "USP Verified",
  "evidence_grade": "moderate"
}
```


---

## `ml\data\raw\verified_supplement_evidence\top-pick-by-category.csv`

- **File Size**: 3.54 KB (3630 bytes)
- **Format**: .CSV
- **Row Count**: 27
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `category` | str | 0 | 0.0% |
| `top_product` | str | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `dose` | str | 0 | 0.0% |
| `serving` | str | 0 | 0.0% |
| `servings_per_container` | int64 | 0 | 0.0% |
| `price` | float64 | 0 | 0.0% |
| `cost_per_day` | float64 | 0 | 0.0% |
| `certification` | str | 16 | 59.3% |
| `pick_type` | str | 0 | 0.0% |
| `catalog_size` | int64 | 0 | 0.0% |
| `has_amazon` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "category": "selenium",
  "top_product": "NOW Supplements Selenium 200mcg",
  "brand": "NOW Foods",
  "dose": "200 mcg",
  "serving": "1 capsule",
  "servings_per_container": "180",
  "price": "7.49",
  "cost_per_day": "0.04",
  "certification": "nan",
  "pick_type": "best-value",
  "catalog_size": "2",
  "has_amazon": "yes"
}
```


---

## `ml_service\datasets\processed\clean_exercises.csv`

- **File Size**: 3.53 KB (3613 bytes)
- **Format**: .CSV
- **Row Count**: 36
- **Column Count**: 8
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `primary_muscle` | str | 0 | 0.0% |
| `secondary_muscles` | str | 3 | 8.3% |
| `equipment` | str | 0 | 0.0% |
| `movement_type` | str | 0 | 0.0% |
| `level` | str | 0 | 0.0% |
| `mechanics` | str | 0 | 0.0% |
| `contraindications` | str | 15 | 41.7% |

### Sample Row (Record 1):
```json
{
  "name": "Flat Dumbbell Bench Press",
  "primary_muscle": "Chest",
  "secondary_muscles": "Triceps, Anterior Deltoids",
  "equipment": "Dumbbells, Flat Bench",
  "movement_type": "Push",
  "level": "Beginner",
  "mechanics": "Compound",
  "contraindications": "Shoulder Impingement"
}
```


---

## `ml_service\datasets\processed\clean_exercises.json`

- **File Size**: 4.67 KB (4781 bytes)
- **Format**: .JSON
- **Row Count**: 18
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `primary_muscle` | str | 0 | 0.0% |
| `secondary_muscles` | str | 0 | 0.0% |
| `equipment` | str | 0 | 0.0% |
| `movement_type` | str | 0 | 0.0% |
| `level` | str | 0 | 0.0% |
| `contraindications` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Flat Dumbbell Bench Press",
  "primary_muscle": "Chest",
  "secondary_muscles": "Triceps, Anterior Deltoids",
  "equipment": "Dumbbells, Flat Bench",
  "movement_type": "Push",
  "level": "Beginner",
  "contraindications": "Shoulder Impingement"
}
```


---

## `ml_service\datasets\processed\clean_indian_foods.csv`

- **File Size**: 44.79 KB (45865 bytes)
- **Format**: .CSV
- **Row Count**: 618
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `name_hindi` | str | 544 | 88.0% |
| `category` | str | 462 | 74.8% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `carbs_g` | float64 | 0 | 0.0% |
| `fiber_g` | float64 | 0 | 0.0% |
| `is_veg` | bool | 0 | 0.0% |
| `is_vegan` | bool | 0 | 0.0% |
| `is_non_veg` | bool | 0 | 0.0% |
| `is_dairy` | bool | 0 | 0.0% |
| `is_egg` | bool | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Goat, shoulder, meat",
  "name_hindi": "nan",
  "category": "Animal Meat",
  "energy_kcal": "188.0",
  "protein_g": "20.3",
  "fat_g": "11.9",
  "carbs_g": "0.0",
  "fiber_g": "0.0",
  "is_veg": "False",
  "is_vegan": "False",
  "is_non_veg": "True",
  "is_dairy": "False"
}
```


---

## `ml_service\datasets\processed\clean_indian_foods.json`

- **File Size**: 191.78 KB (196382 bytes)
- **Format**: .JSON
- **Row Count**: 618
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `name_hindi` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `carbs_g` | float64 | 0 | 0.0% |
| `fiber_g` | float64 | 0 | 0.0% |
| `is_veg` | bool | 0 | 0.0% |
| `is_vegan` | bool | 0 | 0.0% |
| `is_non_veg` | bool | 0 | 0.0% |
| `is_dairy` | bool | 0 | 0.0% |
| `is_egg` | bool | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Goat, shoulder, meat",
  "name_hindi": "",
  "category": "Animal Meat",
  "energy_kcal": "188.0",
  "protein_g": "20.3",
  "fat_g": "11.9",
  "carbs_g": "0.0",
  "fiber_g": "0.0",
  "is_veg": "False",
  "is_vegan": "False",
  "is_non_veg": "True",
  "is_dairy": "False"
}
```


---

## `ml_service\datasets\processed\clean_supplements.csv`

- **File Size**: 48.56 KB (49726 bytes)
- **Format**: .CSV
- **Row Count**: 521
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_name` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `serving_amount_mg` | float64 | 0 | 0.0% |
| `upper_limit_mg` | float64 | 500 | 96.0% |
| `target_goal` | str | 0 | 0.0% |
| `clinical_warnings` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_name": "Super K with Advanced K2 Complex",
  "ingredient": "Vitamin C",
  "category": "vitamin",
  "serving_amount_mg": "10.0",
  "upper_limit_mg": "2000.0",
  "target_goal": "general_fitness",
  "clinical_warnings": "Drink adequate water"
}
```


---

## `ml_service\datasets\processed\clean_supplements.json`

- **File Size**: 140.47 KB (143838 bytes)
- **Format**: .JSON
- **Row Count**: 521
- **Column Count**: 7
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_name` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `serving_amount_mg` | float64 | 0 | 0.0% |
| `upper_limit_mg` | float64 | 500 | 96.0% |
| `target_goal` | str | 0 | 0.0% |
| `clinical_warnings` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_name": "Super K with Advanced K2 Complex",
  "ingredient": "Vitamin C",
  "category": "vitamin",
  "serving_amount_mg": "10.0",
  "upper_limit_mg": "2000.0",
  "target_goal": "general_fitness",
  "clinical_warnings": "Drink adequate water"
}
```


---

## `ml_service\datasets\raw\anuvaad_indb\Anuvaad_INDB_2024.11.xlsx`

- **File Size**: 1038.65 KB (1063574 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 1014
- **Column Count**: 82
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 0 | 0.0% |
| `fibre_g` | float64 | 0 | 0.0% |
| `sfa_mg` | float64 | 0 | 0.0% |
| `mufa_mg` | float64 | 0 | 0.0% |
| `pufa_mg` | float64 | 0 | 0.0% |
| `cholesterol_mg` | float64 | 0 | 0.0% |
| `calcium_mg` | float64 | 0 | 0.0% |
| `phosphorus_mg` | float64 | 0 | 0.0% |
| `magnesium_mg` | float64 | 0 | 0.0% |
| `sodium_mg` | float64 | 0 | 0.0% |
| `potassium_mg` | float64 | 0 | 0.0% |
| `iron_mg` | float64 | 0 | 0.0% |
| `copper_mg` | float64 | 0 | 0.0% |
| `selenium_ug` | float64 | 0 | 0.0% |
| `chromium_mg` | float64 | 0 | 0.0% |
| `manganese_mg` | float64 | 0 | 0.0% |
| `molybdenum_mg` | float64 | 0 | 0.0% |
| `zinc_mg` | float64 | 0 | 0.0% |
| `vita_ug` | float64 | 0 | 0.0% |
| `vite_mg` | float64 | 0 | 0.0% |
| `vitd2_ug` | float64 | 0 | 0.0% |
| `vitd3_ug` | float64 | 0 | 0.0% |
| ... and 52 more columns | | | |

### Sample Row (Record 1):
```json
{
  "food_code": "ASC001",
  "food_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "energy_kj": "68.1615219116211",
  "energy_kcal": "16.144298553466797",
  "carb_g": "2.5819475650787354",
  "protein_g": "0.3878859877586365",
  "fat_g": "0.5320665240287781",
  "freesugar_g": "2.576009511947632",
  "fibre_g": "0.0",
  "sfa_mg": "321.4964294433594",
  "mufa_mg": "144.18052673339844"
}
```


---

## `ml_service\datasets\raw\indian_nutrition_data\animal-meat.json`

- **File Size**: 27.79 KB (28461 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\cereals-and-millets.json`

- **File Size**: 12.40 KB (12700 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\condiments-and-spices.json`

- **File Size**: 14.23 KB (14569 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\edible-oils-and-fats.json`

- **File Size**: 1.71 KB (1749 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\egg-and-egg-products.json`

- **File Size**: 6.03 KB (6179 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\foods-simple.json`

- **File Size**: 58.68 KB (60085 bytes)
- **Format**: .JSON
- **Row Count**: 620
- **Column Count**: 6
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `hindi` | str | 0 | 0.0% |
| `cal` | int64 | 0 | 0.0% |
| `pro` | float64 | 0 | 0.0% |
| `fat` | float64 | 0 | 0.0% |
| `carb` | float64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Amaranth seed, black",
  "hindi": "Ramdana",
  "cal": "356",
  "pro": "14.6",
  "fat": "5.7",
  "carb": "60.0"
}
```


---

## `ml_service\datasets\raw\indian_nutrition_data\foods.json`

- **File Size**: 251.63 KB (257666 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['metadata', 'categories', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\fresh-water-fish-and-shellfish.json`

- **File Size**: 4.21 KB (4310 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\fruits.json`

- **File Size**: 33.37 KB (34168 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\grain-legumes.json`

- **File Size**: 12.26 KB (12557 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\green-leafy-vegetables.json`

- **File Size**: 18.27 KB (18710 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\marine-fish.json`

- **File Size**: 39.90 KB (40862 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\marine-mollusks.json`

- **File Size**: 2.84 KB (2912 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\marine-shellfish.json`

- **File Size**: 3.25 KB (3332 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\milk-and-milk-products.json`

- **File Size**: 4.99 KB (5112 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\miscellaneous-foods.json`

- **File Size**: 0.85 KB (873 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\mushrooms.json`

- **File Size**: 1.66 KB (1699 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\nuts-and-oil-seeds.json`

- **File Size**: 11.64 KB (11915 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\other-vegetables.json`

- **File Size**: 35.61 KB (36464 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\poultry.json`

- **File Size**: 7.39 KB (7572 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\roots-and-tubers.json`

- **File Size**: 9.57 KB (9802 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\indian_nutrition_data\sugars.json`

- **File Size**: 2.86 KB (2931 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['category', 'count', 'foods']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\lindsayjaacks_indb\INDB.xlsx`

- **File Size**: 1038.66 KB (1063585 bytes)
- **Format**: .XLSX
- **Sheets**: Nutrient Data
- **Row Count**: 1014
- **Column Count**: 82
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | float64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 0 | 0.0% |
| `fibre_g` | float64 | 0 | 0.0% |
| `sfa_mg` | float64 | 0 | 0.0% |
| `mufa_mg` | float64 | 0 | 0.0% |
| `pufa_mg` | float64 | 0 | 0.0% |
| `cholesterol_mg` | float64 | 0 | 0.0% |
| `calcium_mg` | float64 | 0 | 0.0% |
| `phosphorus_mg` | float64 | 0 | 0.0% |
| `magnesium_mg` | float64 | 0 | 0.0% |
| `sodium_mg` | float64 | 0 | 0.0% |
| `potassium_mg` | float64 | 0 | 0.0% |
| `iron_mg` | float64 | 0 | 0.0% |
| `copper_mg` | float64 | 0 | 0.0% |
| `selenium_ug` | float64 | 0 | 0.0% |
| `chromium_mg` | float64 | 0 | 0.0% |
| `manganese_mg` | float64 | 0 | 0.0% |
| `molybdenum_mg` | float64 | 0 | 0.0% |
| `zinc_mg` | float64 | 0 | 0.0% |
| `vita_ug` | float64 | 0 | 0.0% |
| `vite_mg` | float64 | 0 | 0.0% |
| `vitd2_ug` | float64 | 0 | 0.0% |
| `vitd3_ug` | float64 | 0 | 0.0% |
| ... and 52 more columns | | | |

### Sample Row (Record 1):
```json
{
  "food_code": "ASC001",
  "food_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "energy_kj": "68.1615219116211",
  "energy_kcal": "16.144298553466797",
  "carb_g": "2.5819475650787354",
  "protein_g": "0.3878859877586365",
  "fat_g": "0.5320665240287781",
  "freesugar_g": "2.576009511947632",
  "fibre_g": "0.0",
  "sfa_mg": "321.4964294433594",
  "mufa_mg": "144.18052673339844"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\UK_fct.xlsx`

- **File Size**: 50.72 KB (51940 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 144
- **Column Count**: 44
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | float64 | 87 | 60.4% |
| `food_code_org` | str | 0 | 0.0% |
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | object | 0 | 0.0% |
| `energy_kcal` | object | 0 | 0.0% |
| `carb_g` | object | 0 | 0.0% |
| `protein_g` | object | 0 | 0.0% |
| `fat_g` | object | 0 | 0.0% |
| `freesugar_g` | object | 0 | 0.0% |
| `fibre_g` | object | 29 | 20.1% |
| `sfa_mg` | object | 2 | 1.4% |
| `mufa_mg` | object | 2 | 1.4% |
| `pufa_mg` | object | 2 | 1.4% |
| `cholesterol_mg` | object | 2 | 1.4% |
| `calcium_mg` | object | 0 | 0.0% |
| `phosphorus_mg` | object | 0 | 0.0% |
| `magnesium_mg` | object | 0 | 0.0% |
| `sodium_mg` | object | 0 | 0.0% |
| `potassium_mg` | object | 0 | 0.0% |
| `iron_mg` | object | 0 | 0.0% |
| `copper_mg` | object | 0 | 0.0% |
| `selenium_ug` | object | 0 | 0.0% |
| `chromium_mg` | float64 | 144 | 100.0% |
| `manganese_mg` | object | 0 | 0.0% |
| `molybdenum_mg` | float64 | 144 | 100.0% |
| `zinc_mg` | object | 0 | 0.0% |
| `vita_ug` | object | 2 | 1.4% |
| `vite_mg` | object | 0 | 0.0% |
| ... and 14 more columns | | | |

### Sample Row (Record 1):
```json
{
  "retention_factor": "nan",
  "food_code_org": "UK-13-146",
  "food_code": "G509",
  "food_name": "Agar, dried",
  "primarysource": "ukfct",
  "energy_kj": "67",
  "energy_kcal": "16",
  "carb_g": "Tr",
  "protein_g": "1.3",
  "fat_g": "1.2",
  "freesugar_g": "Tr",
  "fibre_g": "nan"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\USDA_nrf.xlsx`

- **File Size**: 40.91 KB (41888 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 270
- **Column Count**: 28
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | int64 | 0 | 0.0% |
| `Retention Description` | str | 0 | 0.0% |
| `usda_rf_calcium` | int64 | 0 | 0.0% |
| `usda_rf_iron` | int64 | 0 | 0.0% |
| `usda_rf_magnesium` | int64 | 0 | 0.0% |
| `usda_rf_phosphorus` | int64 | 0 | 0.0% |
| `usda_rf_potassium` | int64 | 0 | 0.0% |
| `usda_rf_sodium` | int64 | 0 | 0.0% |
| `usda_rf_zinc` | int64 | 0 | 0.0% |
| `usda_rf_copper` | int64 | 0 | 0.0% |
| `usda_rf_vitc` | int64 | 0 | 0.0% |
| `usda_rf_vitb1` | int64 | 0 | 0.0% |
| `usda_rf_vitb2` | int64 | 0 | 0.0% |
| `usda_rf_vitb3` | int64 | 0 | 0.0% |
| `usda_rf_vitb6` | int64 | 0 | 0.0% |
| `usda_rf_folate_food` | int64 | 0 | 0.0% |
| `usda_rf_vitb9` | int64 | 0 | 0.0% |
| `usda_rf_folate_total` | int64 | 0 | 0.0% |
| `usda_rf_choline` | int64 | 0 | 0.0% |
| `usda_rf_vitb12` | int64 | 0 | 0.0% |
| `usda_rf_vita_iu` | int64 | 0 | 0.0% |
| `usda_rf_vita_re` | int64 | 0 | 0.0% |
| `usda_rf_alcohol` | int64 | 0 | 0.0% |
| `usda_rf_carotene_beta` | int64 | 0 | 0.0% |
| `usda_rf_carotene_alpha` | int64 | 0 | 0.0% |
| `usda_rf_cryptoxanthin` | int64 | 0 | 0.0% |
| `usda_rf_lycopene` | int64 | 0 | 0.0% |
| `usda_rf_lutein` | int64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "retention_factor": "1",
  "Retention Description": "CHEESE,BAKED",
  "usda_rf_calcium": "100",
  "usda_rf_iron": "100",
  "usda_rf_magnesium": "100",
  "usda_rf_phosphorus": "100",
  "usda_rf_potassium": "100",
  "usda_rf_sodium": "100",
  "usda_rf_zinc": "100",
  "usda_rf_copper": "100",
  "usda_rf_vitc": "65",
  "usda_rf_vitb1": "75"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\US_fct.xlsx`

- **File Size**: 128.96 KB (132051 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1, notes
- **Row Count**: 54
- **Column Count**: 44
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `retention_factor` | float64 | 27 | 50.0% |
| `food_code_org` | str | 0 | 0.0% |
| `food_code` | str | 0 | 0.0% |
| `food_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `energy_kj` | float64 | 0 | 0.0% |
| `energy_kcal` | int64 | 0 | 0.0% |
| `carb_g` | float64 | 0 | 0.0% |
| `protein_g` | float64 | 0 | 0.0% |
| `fat_g` | float64 | 0 | 0.0% |
| `freesugar_g` | float64 | 9 | 16.7% |
| `fibre_g` | float64 | 8 | 14.8% |
| `sfa_mg` | float64 | 4 | 7.4% |
| `mufa_mg` | float64 | 22 | 40.7% |
| `pufa_mg` | float64 | 23 | 42.6% |
| `cholesterol_mg` | float64 | 7 | 13.0% |
| `calcium_mg` | float64 | 5 | 9.3% |
| `phosphorus_mg` | float64 | 29 | 53.7% |
| `magnesium_mg` | float64 | 28 | 51.9% |
| `sodium_mg` | float64 | 2 | 3.7% |
| `potassium_mg` | float64 | 18 | 33.3% |
| `iron_mg` | float64 | 5 | 9.3% |
| `copper_mg` | float64 | 29 | 53.7% |
| `selenium_ug` | float64 | 30 | 55.6% |
| `chromium_mg` | float64 | 54 | 100.0% |
| `manganese_mg` | float64 | 37 | 68.5% |
| `molybdenum_mg` | float64 | 53 | 98.1% |
| `zinc_mg` | float64 | 22 | 40.7% |
| `vita_ug` | float64 | 26 | 48.1% |
| `vite_mg` | float64 | 32 | 59.3% |
| ... and 14 more columns | | | |

### Sample Row (Record 1):
```json
{
  "retention_factor": "nan",
  "food_code_org": "US-806341",
  "food_code": "G536",
  "food_name": "AJWAIN SEED WHOLE ORGANIC SPICES",
  "primarysource": "usda",
  "energy_kj": "995.792",
  "energy_kcal": "238",
  "carb_g": "47.62",
  "protein_g": "23.81",
  "fat_g": "0.0",
  "freesugar_g": "0.0",
  "fibre_g": "47.6"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\Units.xlsx`

- **File Size**: 27.69 KB (28353 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 345
- **Column Count**: 5
- **Duplicate Rows**: 23

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `Food items` | str | 100 | 29.0% |
| `Units` | str | 18 | 5.2% |
| `Units.1` | str | 23 | 6.7% |
| `Remarks` | str | 338 | 98.0% |
| `Source` | str | 175 | 50.7% |

### Sample Row (Record 1):
```json
{
  "Food items": "1 cup",
  "Units": "240ml",
  "Units.1": "240g",
  "Remarks": "nan",
  "Source": "nan"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\recipe_links.xlsx`

- **File Size**: 16.94 KB (17351 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 150
- **Column Count**: 3
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `Food Names` | str | 0 | 0.0% |
| `Food Code` | str | 0 | 0.0% |
| `Link` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "Food Names": "Woodapple juice (Bel ka sharbat)",
  "Food Code": "OSR001",
  "Link": "https://www.betterbutter.in/recipe/32734/wood-apple-bael-juice/\u00a0"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\recipes.xlsx`

- **File Size**: 697.65 KB (714393 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 10271
- **Column Count**: 13
- **Duplicate Rows**: 139

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `ingredient_name_org` | str | 0 | 0.0% |
| `amount_org` | object | 6 | 0.1% |
| `unit_org` | str | 1425 | 13.9% |
| `food_code_org` | str | 123 | 1.2% |
| `food_name_org` | str | 0 | 0.0% |
| `food_code` | str | 123 | 1.2% |
| `food_name` | str | 0 | 0.0% |
| `amount` | float64 | 3 | 0.0% |
| `unit` | str | 3 | 0.0% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "ingredient_name_org": "Milk",
  "amount_org": "50",
  "unit_org": "ml (to taste)",
  "food_code_org": "L002",
  "food_name_org": "Milk, whole, Cow",
  "food_code": "L002",
  "food_name": "Milk, whole, Cow",
  "amount": "50.0"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\recipes_names.xlsx`

- **File Size**: 76.53 KB (78365 bytes)
- **Format**: .XLSX
- **Sheets**: sheet1
- **Row Count**: 1014
- **Column Count**: 5
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual"
}
```


---

## `ml_service\datasets\raw\lindsayjaacks_indb\recipes_servingsize.xlsx`

- **File Size**: 96.34 KB (98654 bytes)
- **Format**: .XLSX
- **Sheets**: Sheet1
- **Row Count**: 1014
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `recipe_code_org` | object | 0 | 0.0% |
| `recipe_code` | str | 0 | 0.0% |
| `recipe_name_org` | str | 0 | 0.0% |
| `recipe_name` | str | 0 | 0.0% |
| `primarysource` | str | 0 | 0.0% |
| `no_of_servings_org` | object | 86 | 8.5% |
| `no_of_servings` | float64 | 82 | 8.1% |
| `size_of_servings_org` | object | 227 | 22.4% |
| `size_of_servings` | float64 | 82 | 8.1% |
| `servings_unit_org` | str | 299 | 29.5% |
| `servings_unit` | str | 97 | 9.6% |
| `remarks_1` | str | 639 | 63.0% |
| `remarks_2` | str | 1009 | 99.5% |

### Sample Row (Record 1):
```json
{
  "recipe_code_org": "5.1",
  "recipe_code": "ASC001",
  "recipe_name_org": "Hot Tea",
  "recipe_name": "Hot tea (Garam Chai)",
  "primarysource": "asc_manual",
  "no_of_servings_org": "2",
  "no_of_servings": "2.0",
  "size_of_servings_org": "1",
  "size_of_servings": "1.0",
  "servings_unit_org": "tea cup",
  "servings_unit": "tea cup",
  "remarks_1": "nan"
}
```


---

## `ml_service\datasets\raw\suppdb\interactions_sample.csv`

- **File Size**: 4.54 KB (4644 bytes)
- **Format**: .CSV
- **Row Count**: 30
- **Column Count**: 8
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `supplement` | str | 0 | 0.0% |
| `partner_type` | str | 0 | 0.0% |
| `partner_name` | str | 0 | 0.0% |
| `severity` | str | 0 | 0.0% |
| `mechanism` | str | 0 | 0.0% |
| `effect` | str | 0 | 0.0% |
| `evidence_grade` | str | 0 | 0.0% |
| `source` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "supplement": "St. John's Wort",
  "partner_type": "drug",
  "partner_name": "cyclosporine",
  "severity": "contraindicated",
  "mechanism": "strong CYP3A4 / P-gp induction",
  "effect": "sub-therapeutic immunosuppression; transplant-rejection risk",
  "evidence_grade": "clinical",
  "source": "MedlinePlus"
}
```


---

## `ml_service\datasets\raw\suppdb\suppdb_sample.csv`

- **File Size**: 549.23 KB (562416 bytes)
- **Format**: .CSV
- **Row Count**: 2249
- **Column Count**: 26
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `product_id` | int64 | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `product_name` | str | 0 | 0.0% |
| `upc_barcode` | str | 0 | 0.0% |
| `form_type` | str | 0 | 0.0% |
| `serving_size_count` | float64 | 0 | 0.0% |
| `serving_size_unit` | str | 0 | 0.0% |
| `servings_per_container` | float64 | 378 | 16.8% |
| `ingredient` | str | 0 | 0.0% |
| `ingredient_form` | str | 0 | 0.0% |
| `ingredient_category` | str | 0 | 0.0% |
| `amount_per_serving_mg` | float64 | 0 | 0.0% |
| `is_proprietary_blend` | int64 | 0 | 0.0% |
| `recommended_daily_mg` | float64 | 1596 | 71.0% |
| `upper_safety_limit_mg` | float64 | 1742 | 77.5% |
| `pubchem_cid` | float64 | 1131 | 50.3% |
| `molecular_formula` | str | 1131 | 50.3% |
| `molecular_weight` | float64 | 1131 | 50.3% |
| `inchikey` | str | 1131 | 50.3% |
| `canonical_smiles` | str | 1131 | 50.3% |
| `product_max_pct_ul` | float64 | 597 | 26.5% |
| `product_over_ul_flag` | int64 | 0 | 0.0% |
| `product_interaction_count` | int64 | 0 | 0.0% |
| `dsld_label_id` | int64 | 0 | 0.0% |
| `source_url` | str | 0 | 0.0% |
| `dataset_version` | float64 | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "product_id": "20",
  "brand": "Life Extension",
  "product_name": "Super K with Advanced K2 Complex",
  "upc_barcode": "7 37870 17249 9",
  "form_type": "Softgel Capsule",
  "serving_size_count": "1.0",
  "serving_size_unit": "Softgel(s)",
  "servings_per_container": "nan",
  "ingredient": "Vitamin C",
  "ingredient_form": "Ascorbyl Palmitate",
  "ingredient_category": "vitamin",
  "amount_per_serving_mg": "10.0"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\condition-ingredient-v1.csv`

- **File Size**: 20.59 KB (21087 bytes)
- **Format**: .CSV
- **Row Count**: 137
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `condition_id` | str | 0 | 0.0% |
| `condition` | str | 0 | 0.0% |
| `canonical_condition_id` | str | 0 | 0.0% |
| `canonical_condition` | str | 0 | 0.0% |
| `relationship` | str | 0 | 0.0% |
| `evidence` | str | 101 | 73.7% |
| `dose` | str | 108 | 78.8% |
| `pmids` | str | 41 | 29.9% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 29 | 21.2% |

### Sample Row (Record 1):
```json
{
  "ingredient_id": "ashwagandha",
  "ingredient": "Ashwagandha",
  "condition_id": "anxiety",
  "condition": "Anxiety",
  "canonical_condition_id": "anxiety",
  "canonical_condition": "Anxiety",
  "relationship": "therapeutic-dose",
  "evidence": "nan",
  "dose": "300-600 mg KSM-66",
  "pmids": "31517876",
  "source": "evidence-engine.clinical_doses",
  "source_url": "nan"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\croissant.json`

- **File Size**: 3.55 KB (3632 bytes)
- **Format**: .JSON
- **Structure**: Dict with keys: ['@context', '@type', 'conformsTo', 'name', 'description', 'url', 'sameAs', 'identifier', 'license', 'creator']
- **Notes**: Non-tabular or complex structured data.


---

## `ml_service\datasets\raw\verified_supplement_evidence\form-bioavailability-v1.csv`

- **File Size**: 7.05 KB (7216 bytes)
- **Format**: .CSV
- **Row Count**: 39
- **Column Count**: 13
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `form` | str | 0 | 0.0% |
| `verdict` | str | 5 | 12.8% |
| `absorption` | str | 5 | 12.8% |
| `bioavailability` | str | 18 | 46.2% |
| `best_for` | str | 18 | 46.2% |
| `avoid_for` | str | 29 | 74.4% |
| `clinical_dose` | str | 18 | 46.2% |
| `side_effects` | str | 12 | 30.8% |
| `pmids` | float64 | 35 | 89.7% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 6 | 15.4% |

### Sample Row (Record 1):
```json
{
  "ingredient_id": "ashwagandha",
  "ingredient": "Ashwagandha",
  "form": "Generic Powder",
  "verdict": "poor",
  "absorption": "unstandardized, variable withanolide content",
  "bioavailability": "nan",
  "best_for": "nan",
  "avoid_for": "nan",
  "clinical_dose": "nan",
  "side_effects": "nan",
  "pmids": "nan",
  "source": "evidence-engine.forms"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\ingredient-master-v1.csv`

- **File Size**: 4.57 KB (4677 bytes)
- **Format**: .CSV
- **Row Count**: 27
- **Column Count**: 17
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `ingredient` | str | 0 | 0.0% |
| `slug` | str | 0 | 0.0% |
| `page` | str | 0 | 0.0% |
| `catalog_size` | int64 | 0 | 0.0% |
| `clinical_dose_target` | str | 14 | 51.9% |
| `top_pick` | str | 0 | 0.0% |
| `top_brand` | str | 0 | 0.0% |
| `top_pick_cost_per_day` | float64 | 0 | 0.0% |
| `cost_per_day_min` | float64 | 0 | 0.0% |
| `cost_per_day_median` | float64 | 0 | 0.0% |
| `top_pick_certification` | str | 16 | 59.3% |
| `category_has_certified_option` | str | 0 | 0.0% |
| `nhanes_deficient_pct` | float64 | 22 | 81.5% |
| `faers_total_events` | float64 | 8 | 29.6% |
| `faers_serious_pct` | float64 | 8 | 29.6% |
| `faers_risk_level` | str | 8 | 29.6% |
| `faers_top_reaction` | str | 8 | 29.6% |

### Sample Row (Record 1):
```json
{
  "ingredient": "Vitamin D3",
  "slug": "vitamin-d3",
  "page": "/vitamin-d/",
  "catalog_size": "7",
  "clinical_dose_target": "1000-2000 IU",
  "top_pick": "Nature Made Vitamin D3 2000 IU",
  "top_brand": "Nature Made",
  "top_pick_cost_per_day": "0.07",
  "cost_per_day_min": "0.07",
  "cost_per_day_median": "0.11",
  "top_pick_certification": "USP Verified",
  "category_has_certified_option": "yes"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\medication-depletion-v1.csv`

- **File Size**: 3.86 KB (3949 bytes)
- **Format**: .CSV
- **Row Count**: 21
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `medication` | str | 0 | 0.0% |
| `medication_id` | str | 0 | 0.0% |
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient_depleted` | str | 0 | 0.0% |
| `relationship` | str | 0 | 0.0% |
| `severity` | str | 3 | 14.3% |
| `effect_size` | str | 10 | 47.6% |
| `us_users_millions` | float64 | 3 | 14.3% |
| `mechanism` | str | 3 | 14.3% |
| `pmids` | float64 | 11 | 52.4% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 7 | 33.3% |

### Sample Row (Record 1):
```json
{
  "medication": "Statins (HMG-CoA Reductase Inhibitors)",
  "medication_id": "statin",
  "ingredient_id": "vitamin-d",
  "ingredient_depleted": "Vitamin D",
  "relationship": "depletes",
  "severity": "low",
  "effect_size": "nan",
  "us_users_millions": "92.0",
  "mechanism": "Cholesterol pathway disruption may reduce D3 synthesis",
  "pmids": "nan",
  "source": "matrix.depletions",
  "source_url": "/medications/statins/"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\population-need-v1.csv`

- **File Size**: 2.37 KB (2429 bytes)
- **Format**: .CSV
- **Row Count**: 16
- **Column Count**: 9
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `population` | str | 0 | 0.0% |
| `population_id` | str | 0 | 0.0% |
| `ingredient_id` | str | 0 | 0.0% |
| `ingredient` | str | 0 | 0.0% |
| `deficiency_prevalence` | str | 0 | 0.0% |
| `mechanism` | str | 0 | 0.0% |
| `compounds_with` | str | 11 | 68.8% |
| `source` | str | 0 | 0.0% |
| `source_url` | str | 3 | 18.8% |

### Sample Row (Record 1):
```json
{
  "population": "Adults 65+",
  "population_id": "elderly",
  "ingredient_id": "calcium",
  "ingredient": "Calcium",
  "deficiency_prevalence": "30-40%",
  "mechanism": "Reduced absorption + vitamin D deficiency",
  "compounds_with": "ppi",
  "source": "matrix.population_risks",
  "source_url": "nan"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\supplement-evidence-v1.csv`

- **File Size**: 13.10 KB (13411 bytes)
- **Format**: .CSV
- **Row Count**: 72
- **Column Count**: 16
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `name` | str | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `category` | str | 0 | 0.0% |
| `form` | str | 0 | 0.0% |
| `dose_per_serving` | int64 | 0 | 0.0% |
| `dose_unit` | str | 0 | 0.0% |
| `serving_size` | str | 0 | 0.0% |
| `servings_per_container` | int64 | 0 | 0.0% |
| `price_usd` | float64 | 0 | 0.0% |
| `cost_per_day_usd` | float64 | 0 | 0.0% |
| `third_party_certification` | str | 29 | 40.3% |
| `evidence_grade` | str | 0 | 0.0% |
| `primary_use` | str | 0 | 0.0% |
| `pubmed_ids` | str | 48 | 66.7% |
| `editorial_pick` | str | 25 | 34.7% |
| `amazon_asin` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "name": "Nature Made Biotin 2500 mcg Extra Strength",
  "brand": "Nature Made",
  "category": "biotin",
  "form": "biotin",
  "dose_per_serving": "2500",
  "dose_unit": "mcg",
  "serving_size": "1 softgel",
  "servings_per_container": "150",
  "price_usd": "9.49",
  "cost_per_day_usd": "0.06",
  "third_party_certification": "USP Verified",
  "evidence_grade": "moderate"
}
```


---

## `ml_service\datasets\raw\verified_supplement_evidence\top-pick-by-category.csv`

- **File Size**: 3.54 KB (3630 bytes)
- **Format**: .CSV
- **Row Count**: 27
- **Column Count**: 12
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `category` | str | 0 | 0.0% |
| `top_product` | str | 0 | 0.0% |
| `brand` | str | 0 | 0.0% |
| `dose` | str | 0 | 0.0% |
| `serving` | str | 0 | 0.0% |
| `servings_per_container` | int64 | 0 | 0.0% |
| `price` | float64 | 0 | 0.0% |
| `cost_per_day` | float64 | 0 | 0.0% |
| `certification` | str | 16 | 59.3% |
| `pick_type` | str | 0 | 0.0% |
| `catalog_size` | int64 | 0 | 0.0% |
| `has_amazon` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "category": "selenium",
  "top_product": "NOW Supplements Selenium 200mcg",
  "brand": "NOW Foods",
  "dose": "200 mcg",
  "serving": "1 capsule",
  "servings_per_container": "180",
  "price": "7.49",
  "cost_per_day": "0.04",
  "certification": "nan",
  "pick_type": "best-value",
  "catalog_size": "2",
  "has_amazon": "yes"
}
```


---

## `smart_gym_member_app\ios\Runner\Assets.xcassets\AppIcon.appiconset\Contents.json`

- **File Size**: 2.58 KB (2641 bytes)
- **Format**: .JSON
- **Row Count**: 19
- **Column Count**: 4
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `size` | str | 0 | 0.0% |
| `idiom` | str | 0 | 0.0% |
| `filename` | str | 0 | 0.0% |
| `scale` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "size": "20x20",
  "idiom": "iphone",
  "filename": "Icon-App-20x20@2x.png",
  "scale": "2x"
}
```


---

## `smart_gym_member_app\ios\Runner\Assets.xcassets\LaunchImage.imageset\Contents.json`

- **File Size**: 0.40 KB (414 bytes)
- **Format**: .JSON
- **Row Count**: 3
- **Column Count**: 3
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `idiom` | str | 0 | 0.0% |
| `filename` | str | 0 | 0.0% |
| `scale` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "idiom": "universal",
  "filename": "LaunchImage.png",
  "scale": "1x"
}
```


---

## `smart_gym_member_app\macos\Runner\Assets.xcassets\AppIcon.appiconset\Contents.json`

- **File Size**: 1.33 KB (1359 bytes)
- **Format**: .JSON
- **Row Count**: 10
- **Column Count**: 4
- **Duplicate Rows**: 0

### Columns & Types:
| Column Name | Dtype | Null Count | % Missing |
|---|---|---|---|
| `size` | str | 0 | 0.0% |
| `idiom` | str | 0 | 0.0% |
| `filename` | str | 0 | 0.0% |
| `scale` | str | 0 | 0.0% |

### Sample Row (Record 1):
```json
{
  "size": "16x16",
  "idiom": "mac",
  "filename": "app_icon_16.png",
  "scale": "1x"
}
```


---
