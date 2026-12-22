import java.net.URI;
import java.net.http.*;
import java.util.regex.*;
public class ApiContract {
 static final String base=System.getenv().getOrDefault("BASE_URL","http://127.0.0.1:4100");
 static final HttpClient client=HttpClient.newHttpClient();
 static HttpResponse<String> call(String method,String path,String token,String data)throws Exception{
  var req=HttpRequest.newBuilder(URI.create(base+path)).header("Content-Type","application/json");
  if(token!=null)req.header("Authorization","Bearer "+token);
  return client.send(req.method(method,data==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(data)).build(),HttpResponse.BodyHandlers.ofString());
 }
 static void status(HttpResponse<String> r,int expected){if(r.statusCode()!=expected)throw new AssertionError("Expected "+expected+" got "+r.statusCode()+" "+r.body());}
 static String field(String json,String name){var m=Pattern.compile("\""+name+"\"\\s*:\\s*\"([^\"]+)\"").matcher(json);if(!m.find())throw new AssertionError("Missing "+name);return m.group(1);}
 public static void main(String[] args)throws Exception{
  status(call("GET","/api/defects",null,null),401);
  var login=call("POST","/api/login",null,"{\"username\":\"tester\",\"password\":\""+System.getenv("TESTER_PASSWORD")+"\"}");status(login,200);String token=field(login.body(),"token");
  status(call("POST","/api/defects",token,"{\"title\":\"abc\",\"severity\":\"low\"}"),422);
  var created=call("POST","/api/defects",token,"{\"title\":\"Java contract verification\",\"severity\":\"high\"}");status(created,201);
  String id=field(created.body(),"id");var retrieved=call("GET","/api/defects/"+id,token,null);status(retrieved,200);
  if(!field(retrieved.body(),"title").equals("Java contract verification"))throw new AssertionError("Incorrect title");
  System.out.println("Java API contract: 5 checks passed");
 }
}
