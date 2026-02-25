// this service must be in the NEO environment

function handlePost(){
    var body, parsedBody, conn, q1, q2, pstmt, pstmt2, rs, rs2, output = {};
    
    conn = $.db.getConnection();
    body = $.request.body ? $.request.body.asString() : null;
    
    if(!body){
        throw 'Invalid body';
    }

    parsedBody = JSON.parse($.request.body.asString());

    q1 = ' SELECT TABLE_NAME FROM "SYS"."TABLES" WHERE SCHEMA_NAME = \'enter_schema_name_here\' ORDER BY TABLE_OID LIMIT 1 OFFSET ? ';
    pstmt = conn.prepareStatement(q1);
    pstmt.setInteger(1, parsedBody.offset);
    rs = pstmt.executeQuery();

    q2 = ' CALL SYS.GET_OBJECT_DEFINITION(\'enter_schema_name_here\', ?) ';
    pstmt2 = conn.prepareCall(q2);

    if(rs.next()){
        output.table = rs.getNString(1);
        try{
            pstmt2.setNString(1, rs.getNString(1));
            pstmt2.execute();
            rs2 = pstmt2.getResultSet();
            if(rs2.next()){
                output.query = rs2.getNString(5);
            }
        } catch(e){
            $.response.setBody(JSON.stringify(output));
            return;
        }
    } else{
        output.query = '';
        output.table = '';
        output.status = 'Completed';
    }
    
    $.response.setBody(JSON.stringify(output));
    $.response.status = $.net.http.OK;
}


//Function for validation of input. Returns true/false for valid/invalid inputs
function validateInput() {
	return true;
}

//  Request process
function processRequest() {
	if (validateInput()) {
		try {
			switch ($.request.method) {
				case $.net.http.POST: // POST method is used.
					handlePost();
					break;
				default:
					$.response.status = $.net.http.METHOD_NOT_ALLOWED;
					$.response.setBody("Wrong request method");
					break;
			}
			$.response.contentType = "application/json"; // Setting content type to application/json
		} catch (e) {
			$.response.setBody("Failed to execute action: " + e.toString());
		}
	}
} //Call request processing
processRequest();