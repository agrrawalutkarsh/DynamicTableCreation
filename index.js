const axios = require("axios");
const path = require("path");
const fs = require("fs");

async function fetchData() {
    let offset = 0;
    let status = "Not Completed";

    // If tables folder is not present, create it
    if (!fs.existsSync(path.join(__dirname, "tables"))) {
        fs.mkdirSync(path.join(__dirname, "tables"));
    }

    // If errorTables folder is not present, create it
    if (!fs.existsSync(path.join(__dirname, "errorTables"))) {
        fs.mkdirSync(path.join(__dirname, "errorTables"));
    }

    const requiredEnvVars = ["NEO_BASE_URL", "NEO_SCHEMA_NAME", "NEO_USERNAME", "NEO_PASSWORD"];

    for (const val of requiredEnvVars) {
        if (!process.env[val]) {
            throw new Error(`Please load the environment with ${val}`);
        }
    }

    while (status !== "Completed") {
        await axios.post(process.env.NEO_BASE_URL + "/" + process.env.NEO_SCHEMA_NAME + "/GetTableDefinition.xsjs", { offset },
            {
                headers: {
                    "Content-Type": "application/json",
                },
                auth: {
                    username: process.env.NEO_USERNAME,
                    password: process.env.NEO_PASSWORD,
                },
            }
        )
            .then((response) => {
                status = response.data.status;
                let query = response.data.query;
                let tableName = response.data.table;
                console.log(`Processing table: ${tableName}`);

                if (tableName && query) {
                    query = query.replace(/\bCS_\w*\b/g, "");
                    query = query.replace(`"${process.env.NEO_SCHEMA_NAME}".`, "");
                    query = query.replace("CREATE COLUMN TABLE", "COLUMN TABLE");
                    query = query.replace(/CONSTRAINT\s+"[^"]+"\s+/gi, "");
                    const columnToInsert = '"RMS_REQUEST_ID" NVARCHAR(150) COMMENT \'Used for RMS\', ';
                    // Matches 'COLUMN TABLE "DYNAMIC_TABLE_NAME" (' or 'COLUMN TABLE DYNAMIC_TABLE_NAME ('
                    query = query.replace(/(COLUMN TABLE\s+(?:"[^"]+"|\w+)\s*\()/g, `$1${columnToInsert}`);
                    const fileName = `${tableName}.hdbtable`;
                    const filePath = path.join(__dirname, "tables", fileName);
                    fs.writeFileSync(filePath, query, "utf8");
                    console.log(`File created: ${filePath}`);
                } else {
                    throw new Error(tableName);
                }
            })
            .catch((error) => {
                console.error("Error fetching data:", error.message);
                if (error.message) {
                    const filePath = path.join(__dirname, "errorTables", error.message);

                    fs.writeFileSync(filePath, "error creating table", "utf8");
                    console.log(`File created: ${filePath}`);
                }
            });
        offset++;
    }
}

fetchData();
