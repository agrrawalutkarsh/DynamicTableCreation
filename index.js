const axios = require("axios");
const path = require("path");
const fs = require("fs");

async function fetchData() {
    let offset = 0;
    let status = "Not Completed";
    while (status !== "Completed") {
        await axios
            .post(
                "neo_db_path_to_this_service/GetTableDefinition.xsjs",
                {
                    offset,
                },
                {
                    headers: {
                        "Content-Type": "application/json",
                    },
                    auth: {
                        username: "enter_username_here",
                        password: "enter_password_here",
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
                    query = query.replace('"schema_name".', "");
                    query = query.replace("CREATE COLUMN TABLE", "COLUMN TABLE");
                    query = query.replace(/CONSTRAINT\s+"[^"]+"\s+/gi, "");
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
