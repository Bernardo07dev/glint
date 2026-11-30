-- AlterTable
ALTER TABLE "PlanTask" DROP COLUMN "stepsPlan";

-- AlterTable
ALTER TABLE "PlanTaskStepProgress" DROP COLUMN "checkedItems",
DROP COLUMN "totalChecklistItems";
