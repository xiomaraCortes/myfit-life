const VERSION = "0.2.0";
const json = (data, status = 200) => Response.json(data, {status, headers: {"Cache-Control":"no-store"}});
export default {
  async fetch(request, env) {
    const route = request.method + " " + new URL(request.url).pathname;
    switch(route) {
      case "GET /": return json({service:"myfit-life-notifications",version:VERSION,status:"UP"});
      case "GET /health":
        try {
          await env.SUBSCRIPTIONS.get("__healthcheck__");
          return json({status:"UP",components:{worker:"UP",kv:"UP"}});
        } catch {
          return json({status:"DOWN",components:{worker:"UP",kv:"DOWN"}},503);
        }
      case "GET /config": return json({enabled:false,publicKey:env.VAPID_PUBLIC_KEY || null,status:"SETUP_PENDING"});
      case "POST /subscribe":
      case "POST /unsubscribe":
      case "POST /notify": return json({status:"SETUP_PENDING",message:"Notifications are not enabled yet"},503);
      default: return json({error:"Route not found"},404);
    }
  }
};
